import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, browsing = true } = await req.json();
    console.log('Received message:', message, 'Browsing enabled:', browsing);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    let systemPrompt = "You are a general knowledge assistant. Provide clear, accurate, and helpful responses.";
    
    // Perform web search if browsing is enabled
    if (browsing) {
      console.log('Performing web search for:', message);
      const searchQuery = encodeURIComponent(message);
      const searchResponse = await fetch(`https://api.duckduckgo.com/?q=${searchQuery}&format=json`);
      const searchData = await searchResponse.json();
      
      let webInfo = "No direct answer found on the web.";
      if (searchData.AbstractText) {
        webInfo = searchData.AbstractText;
      } else if (searchData.RelatedTopics && searchData.RelatedTopics.length > 0) {
        for (const topic of searchData.RelatedTopics) {
          if (topic.Text) {
            webInfo = topic.Text;
            break;
          }
        }
      }
      
      console.log('Web search result:', webInfo);
      systemPrompt = `You are a general knowledge assistant. Use the following web information if relevant: ${webInfo}`;
    }

    // Call Lovable AI
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI gateway error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Payment required. Please add credits to your workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error('AI gateway error');
    }

    const aiData = await aiResponse.json();
    const reply = aiData.choices[0].message.content;
    
    console.log('AI response generated successfully');

    return new Response(
      JSON.stringify({ reply }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in gpt-assistant function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

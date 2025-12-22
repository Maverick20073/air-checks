import React, { useState } from 'react';
import { Download, FileImage, FileText, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ExportButtonProps {
  targetRef: React.RefObject<HTMLDivElement>;
  locationA?: string;
  locationB?: string;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  targetRef,
  locationA,
  locationB,
}) => {
  const [isExporting, setIsExporting] = useState(false);

  const getFileName = (extension: string) => {
    const date = new Date().toISOString().split('T')[0];
    const locA = locationA?.replace(/[^a-zA-Z0-9]/g, '_') || 'LocationA';
    const locB = locationB?.replace(/[^a-zA-Z0-9]/g, '_') || 'LocationB';
    return `comparison_${locA}_vs_${locB}_${date}.${extension}`;
  };

  const captureElement = async () => {
    if (!targetRef.current) {
      throw new Error('No content to export');
    }

    const canvas = await html2canvas(targetRef.current, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    return canvas;
  };

  const exportAsImage = async () => {
    setIsExporting(true);
    try {
      const canvas = await captureElement();
      const link = document.createElement('a');
      link.download = getFileName('png');
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success('Image downloaded successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export as image');
    } finally {
      setIsExporting(false);
    }
  };

  const exportAsPDF = async () => {
    setIsExporting(true);
    try {
      const canvas = await captureElement();
      const imgData = canvas.toDataURL('image/png');
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      // Calculate PDF dimensions (A4 width in points = 595.28)
      const pdfWidth = 595.28;
      const pdfHeight = (imgHeight * pdfWidth) / imgWidth;
      
      const pdf = new jsPDF({
        orientation: pdfHeight > pdfWidth ? 'portrait' : 'landscape',
        unit: 'pt',
        format: [pdfWidth, pdfHeight],
      });

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(getFileName('pdf'));
      toast.success('PDF downloaded successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export as PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const shareImage = async () => {
    setIsExporting(true);
    try {
      const canvas = await captureElement();
      
      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error('Failed to create shareable image');
          setIsExporting(false);
          return;
        }

        const file = new File([blob], getFileName('png'), { type: 'image/png' });

        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'AQI & Weather Comparison',
            text: `Comparison between ${locationA || 'Location A'} and ${locationB || 'Location B'}`,
            files: [file],
          });
          toast.success('Shared successfully!');
        } else {
          // Fallback: copy to clipboard
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          toast.success('Image copied to clipboard!');
        }
        setIsExporting(false);
      }, 'image/png');
    } catch (error) {
      console.error('Share error:', error);
      toast.error('Failed to share');
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={isExporting}>
          {isExporting ? (
            <>
              <Download className="h-4 w-4 mr-2 animate-pulse" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="h-4 w-4 mr-2" />
              Export
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportAsImage}>
          <FileImage className="h-4 w-4 mr-2" />
          Save as Image (PNG)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportAsPDF}>
          <FileText className="h-4 w-4 mr-2" />
          Save as PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={shareImage}>
          <Share2 className="h-4 w-4 mr-2" />
          Share
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

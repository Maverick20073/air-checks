import React, { useState } from 'react';
import { Download, FileImage, FileText, Share2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ExportButtonProps {
  targetRef: React.RefObject<HTMLDivElement>;
  printableRef?: React.RefObject<HTMLDivElement>;
  locationA?: string;
  locationB?: string;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  targetRef,
  printableRef,
  locationA,
  locationB,
}) => {
  const [isExporting, setIsExporting] = useState(false);

  const getFileName = (extension: string) => {
    const date = new Date().toISOString().split('T')[0];
    const locA = locationA?.replace(/[^a-zA-Z0-9]/g, '_') || 'LocationA';
    const locB = locationB?.replace(/[^a-zA-Z0-9]/g, '_') || 'LocationB';
    return `AQI_Comparison_${locA}_vs_${locB}_${date}.${extension}`;
  };

  const captureElement = async (ref: React.RefObject<HTMLDivElement>) => {
    if (!ref.current) {
      throw new Error('No content to export');
    }

    const canvas = await html2canvas(ref.current, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: ref.current.scrollWidth,
      height: ref.current.scrollHeight,
    });

    return canvas;
  };

  const exportAsImage = async () => {
    setIsExporting(true);
    try {
      const ref = printableRef?.current ? printableRef : targetRef;
      const canvas = await captureElement(ref);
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
      const ref = printableRef?.current ? printableRef : targetRef;
      const canvas = await captureElement(ref);
      const imgData = canvas.toDataURL('image/png');
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      // A4 dimensions in points
      const a4Width = 595.28;
      const a4Height = 841.89;
      
      // Calculate scaling to fit width while maintaining aspect ratio
      const scale = a4Width / imgWidth;
      const scaledHeight = imgHeight * scale;
      
      // Determine if we need multiple pages
      const totalPages = Math.ceil(scaledHeight / a4Height);
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4',
      });

      // Add title page header
      pdf.setFontSize(10);
      pdf.setTextColor(128, 128, 128);
      
      if (totalPages === 1) {
        pdf.addImage(imgData, 'PNG', 0, 0, a4Width, scaledHeight);
      } else {
        // Multi-page PDF
        for (let page = 0; page < totalPages; page++) {
          if (page > 0) {
            pdf.addPage();
          }
          
          const yOffset = -page * a4Height;
          pdf.addImage(imgData, 'PNG', 0, yOffset, a4Width, scaledHeight);
          
          // Add page number
          pdf.setFontSize(9);
          pdf.setTextColor(150, 150, 150);
          pdf.text(`Page ${page + 1} of ${totalPages}`, a4Width - 60, a4Height - 20);
        }
      }

      pdf.save(getFileName('pdf'));
      toast.success('PDF downloaded successfully! Ready for printing.');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export as PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const printReport = () => {
    const ref = printableRef?.current ? printableRef : targetRef;
    if (!ref.current) {
      toast.error('No content to print');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow pop-ups to print');
      return;
    }

    const content = ref.current.innerHTML;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>AQI & Weather Comparison Report</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: system-ui, -apple-system, sans-serif;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            @media print {
              body {
                padding: 0;
              }
              @page {
                size: A4;
                margin: 15mm;
              }
            }
            table {
              border-collapse: collapse;
              width: 100%;
            }
            th, td {
              border: 1px solid #d1d5db;
              padding: 8px 12px;
            }
            th {
              background-color: #f3f4f6 !important;
            }
            .bg-blue-50 { background-color: #eff6ff !important; }
            .bg-emerald-50 { background-color: #ecfdf5 !important; }
            .bg-amber-50 { background-color: #fffbeb !important; }
            .bg-gray-50 { background-color: #f9fafb !important; }
            .bg-gray-100 { background-color: #f3f4f6 !important; }
            .border-blue-200 { border-color: #bfdbfe !important; }
            .border-emerald-200 { border-color: #a7f3d0 !important; }
            .border-amber-200 { border-color: #fde68a !important; }
            .border-gray-200 { border-color: #e5e7eb !important; }
            .border-gray-300 { border-color: #d1d5db !important; }
            .text-blue-600, .text-blue-700, .text-blue-800, .text-blue-900 { color: #1d4ed8 !important; }
            .text-emerald-600, .text-emerald-700, .text-emerald-800, .text-emerald-900 { color: #047857 !important; }
            .text-amber-800, .text-amber-900 { color: #92400e !important; }
            .text-gray-500, .text-gray-600 { color: #6b7280 !important; }
            .text-gray-700 { color: #374151 !important; }
            .text-gray-900 { color: #111827 !important; }
          </style>
        </head>
        <body>
          ${content}
        </body>
      </html>
    `);

    printWindow.document.close();
    
    // Wait for content and charts to render
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }, 500);
    
    toast.success('Print dialog opened');
  };

  const shareImage = async () => {
    setIsExporting(true);
    try {
      const ref = printableRef?.current ? printableRef : targetRef;
      const canvas = await captureElement(ref);
      
      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error('Failed to create shareable image');
          setIsExporting(false);
          return;
        }

        const file = new File([blob], getFileName('png'), { type: 'image/png' });

        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'AQI & Weather Comparison Report',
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
        <Button 
          disabled={isExporting}
          size="lg"
          className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg font-semibold gap-2"
        >
          {isExporting ? (
            <>
              <Download className="h-5 w-5 animate-pulse" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="h-5 w-5" />
              Export & Print
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={printReport} className="cursor-pointer">
          <Printer className="h-4 w-4 mr-2" />
          Print Report
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={exportAsPDF} className="cursor-pointer">
          <FileText className="h-4 w-4 mr-2" />
          Save as PDF (Print Ready)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportAsImage} className="cursor-pointer">
          <FileImage className="h-4 w-4 mr-2" />
          Save as Image (PNG)
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={shareImage} className="cursor-pointer">
          <Share2 className="h-4 w-4 mr-2" />
          Share
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
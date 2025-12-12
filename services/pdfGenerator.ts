import { jsPDF } from "jspdf";
import { EventConfig, Participant } from "../types";

const getPdfFontName = (font: string): string => {
    const f = (font || '').toLowerCase();
    if (f.includes('helvetica') || f.includes('arial')) return 'Helvetica';
    if (f.includes('times')) return 'Times';
    if (f.includes('courier')) return 'Courier';
    // Fallback for custom fonts usually handled by addFont, but if standard fails:
    return 'Helvetica'; 
};

export const generateCertificate = (participant: Participant, config: EventConfig): Promise<void> => {
    return new Promise((resolve, reject) => {
        try {
            // A4 Landscape: 297mm x 210mm
            const doc = new jsPDF({
                orientation: 'l',
                unit: 'mm',
                format: 'a4'
            });

            // Handle Custom Fonts
            if (config.font_is_custom && config.font_data_base64 && config.font) {
                try {
                    const fileName = `${config.font}.ttf`;
                    doc.addFileToVFS(fileName, config.font_data_base64);
                    doc.addFont(fileName, config.font, 'normal');
                } catch (e) {
                    console.warn("Failed to load custom font", e);
                }
            }

            const width = doc.internal.pageSize.getWidth();
            const height = doc.internal.pageSize.getHeight();

            // Load Background Image
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.src = config.bg_url || '';

            img.onload = () => {
                try {
                    doc.addImage(img, 'JPEG', 0, 0, width, height);
                    
                    const fontName = config.font_is_custom ? config.font : getPdfFontName(config.font);
                    doc.setFont(fontName, 'normal');
                    doc.setTextColor(config.color || '#000000');

                    // Name
                    doc.setFontSize(config.font_size || 24);
                    doc.text(participant.nombre || '', config.nombre_x, config.nombre_y, { align: 'center' });

                    // ID
                    doc.setFontSize((config.font_size || 24) * 0.6);
                    doc.text(`${config.landing_input_label}: ${participant.cedula}`, config.cedula_x, config.cedula_y, { align: 'center' });

                    // Save
                    const safeName = (participant.nombre || 'certificate').replace(/[^a-z0-9]/gi, '_');
                    doc.save(`${config.slug}_${safeName}.pdf`);
                    resolve();
                } catch (err) {
                    reject(err);
                }
            };

            img.onerror = () => {
                console.warn("Background image failed to load. Generating text only.");
                const fontName = config.font_is_custom ? config.font : getPdfFontName(config.font);
                doc.setFont(fontName, 'normal');
                doc.setTextColor(config.color || '#000000');

                // Name
                doc.setFontSize(config.font_size || 24);
                doc.text(participant.nombre || '', config.nombre_x, config.nombre_y, { align: 'center' });

                // ID
                doc.setFontSize((config.font_size || 24) * 0.6);
                doc.text(`${config.landing_input_label}: ${participant.cedula}`, config.cedula_x, config.cedula_y, { align: 'center' });

                const safeName = (participant.nombre || 'certificate').replace(/[^a-z0-9]/gi, '_');
                doc.save(`${config.slug}_${safeName}.pdf`);
                resolve();
            };

            // If no image URL is present, trigger onerror manually or handle immediately
            if (!config.bg_url) {
                img.onerror!(new Event('error'));
            }

        } catch (e) {
            reject(e);
        }
    });
};
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const { appliquerPapeterieSii, SII_NOM_OFFICIEL } = require('../lib/papeterieSii');

/**
 * Génère une attestation de travail au format PDF (papeterie officielle SII)
 * @param {Object} employee - Données de l'employé
 * @param {Object} companyInfo - Informations de l'entreprise
 * @returns {Promise<string>} - Chemin vers le fichier PDF généré
 */
exports.generateEmploymentCertificate = (employee, companyInfo = { name: SII_NOM_OFFICIEL, address: "06 BP 207 Abidjan 06" }) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50, size: 'A4' });
            
            // S'assurer que le dossier uploads/documents existe
            const dir = path.join(__dirname, '../uploads/documents');
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            const fileName = `Attestation_${employee.firstName}_${employee.lastName}_${Date.now()}.pdf`;
            const filePath = path.join(dir, fileName);
            const relativePath = `/uploads/documents/${fileName}`;

            const writeStream = fs.createWriteStream(filePath);
            doc.pipe(writeStream);

            // Papeterie officielle SII (en-tête, encadré titre, pied de page légal)
            appliquerPapeterieSii(doc, { titre: 'ATTESTATION DE TRAVAIL' });

            // Corps du texte (Times-Roman formel)
            const hireDate = employee.hireDate
                ? new Date(employee.hireDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
                : 'une date non spécifiée';
            const civilite = (employee.gender || '').toLowerCase().startsWith('f') ? 'Madame' : 'Monsieur';
            const nomComplet = `${(employee.lastName || '').toUpperCase()} ${(employee.firstName || '').toUpperCase()}`.trim();

            doc.font('Times-Roman').fontSize(12).fillColor('#000000')
                .text('Nous, soussignés, la ', { continued: true, align: 'justify', lineGap: 5 })
                .font('Times-Bold').text(`« ${SII_NOM_OFFICIEL}(SII) » 06 BP 207 Abidjan 06, `, { continued: true })
                .font('Times-Roman').text('attestons par la présente que :');
            doc.moveDown(1.5);

            doc.font('Times-Bold').text(`${civilite} ${nomComplet}`, { continued: true, align: 'justify', lineGap: 5 })
                .font('Times-Roman').text(' est embauché(e) dans notre société depuis le ', { continued: true })
                .font('Times-Bold').text(`${hireDate}. `, { continued: true })
                .font('Times-Roman').text('Il/Elle exerce à ce jour en qualité de ', { continued: true })
                .font('Times-Bold').text(`${employee.positionTitle || 'Collaborateur'}`, { continued: Boolean(employee.cnpsNumber) });
            if (employee.cnpsNumber) {
                doc.font('Times-Roman').text('. Immatriculé(e) à la CNPS sous le numéro : ', { continued: true })
                   .font('Times-Bold').text(`${employee.cnpsNumber}.`);
            }
            doc.moveDown(1.5);

            doc.font('Times-Roman').text(`En foi de quoi, la présente attestation lui est délivrée pour servir et valoir ce que de droit.`, { lineGap: 4 });
            doc.moveDown(2);

            const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
            doc.font('Times-Bold').text(`Fait à Abidjan le, ${today}.`, { align: 'left' });
            doc.moveDown(3.5);

            doc.font('Times-Bold').text('Le Directeur des Opérations', { align: 'right' });
            doc.moveDown(2.5);
            doc.font('Times-Bold').text('LA DIRECTION GÉNÉRALE', { align: 'right' });

            doc.end();

            writeStream.on('finish', () => {
                resolve(relativePath);
            });
            writeStream.on('error', reject);
        } catch (error) {
            reject(error);
        }
    });
};

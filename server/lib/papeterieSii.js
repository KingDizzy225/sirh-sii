const fs = require('fs');
const path = require('path');

/**
 * Papeterie officielle de la Société Ivoirienne d'Investissement (SII).
 *
 * Reproduit fidèlement le papier à en-tête officiel SII :
 *  - En-tête : logo SII à gauche, raison sociale en Times Bleu Marine (#001B6B),
 *    filet horizontal épais Bleu Marine sur toute la largeur.
 *  - Encadré de titre centré : rectangle aux coins arrondis, bordure noire 3 pt,
 *    titre centré en Times-Bold majuscules.
 *  - Pied de page : filet horizontal Bleu Marine + 4 lignes légales centrées en
 *    Times-Italic Bleu Marine (Siège Cocody Danga, Tél/Fax, NCC/RCCM, SGBCI/Email).
 */

const SII_NAVY = '#001B6B';
const SII_NOM_OFFICIEL = "Société Ivoirienne d'Investissement";

const SII_MENTIONS_PIED = [
    'SA – Siège Social : Cocody DANGA à 100m de la pharmacie de la cité Rouge face Inspection Primaire Cocody II',
    '06BP 207 Abidjan 06 - Tél : (225) 22 44 04 54 - Fax : (225) 22 44 04 81',
    "N CC : 0330532 H - Régime d'imposition : Réel Normal – centre des impôts : Cocody - RCCM : CI-AB-2002-B-274589",
    'SGBCI : N°111 483 348 08 - E-mail : sii@aviso.ci'
];

function resoudreLogo() {
    try {
        const identite = require('./identite');
        const custom = identite.cheminLogo && identite.cheminLogo();
        if (custom && fs.existsSync(custom)) return custom;
    } catch {}
    const candidates = [
        path.join(__dirname, '../../public/logo.png'),
        path.join(__dirname, '../uploads/logo.png')
    ];
    return candidates.find((p) => fs.existsSync(p)) || null;
}

/**
 * Dessine le pied de page officiel SII sur la page courante (sans déplacer le curseur `doc.y`).
 */
function dessinerPiedDePageSii(doc) {
    const savedX = doc.x;
    const savedY = doc.y;
    const savedBottom = doc.page.margins.bottom;

    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const barY = pageH - 68;

    // Éviter que PDFKit ne crée une page supplémentaire en écrivant dans la marge basse
    doc.page.margins.bottom = 0;

    doc.save();
    doc.rect(18, barY, pageW - 36, 3.5).fill(SII_NAVY);

    doc.font('Times-Italic').fontSize(8.2).fillColor(SII_NAVY);
    let y = barY + 8;
    for (const ligne of SII_MENTIONS_PIED) {
        doc.text(ligne, 24, y, { width: pageW - 48, align: 'center', lineBreak: false });
        y += 11.5;
    }
    doc.restore();

    doc.page.margins.bottom = savedBottom;
    doc.x = savedX;
    doc.y = savedY;
}

/**
 * Dessine l'encadré de titre arrondi à bordure noire (style ATTESTATION DE TRAVAIL).
 */
function dessinerTitreEncadre(doc, titre, yTop) {
    const pageW = doc.page.width;
    const texte = String(titre || '').toUpperCase();
    const boxW = Math.min(pageW - 140, Math.max(290, texte.length * 10.5 + 56));
    const boxH = 38;
    const boxX = (pageW - boxW) / 2;
    const boxY = yTop != null ? yTop : doc.y;

    doc.save();
    doc.lineWidth(3).strokeColor('#000000').fillColor('#ffffff');
    doc.roundedRect(boxX, boxY, boxW, boxH, 8).fillAndStroke('#ffffff', '#000000');
    doc.font('Times-Bold').fontSize(15).fillColor('#000000')
       .text(texte, boxX + 10, boxY + 11, { width: boxW - 20, align: 'center', lineBreak: false });
    doc.restore();

    doc.x = doc.page.margins.left;
    doc.y = boxY + boxH + 28;
}

/**
 * Applique l'en-tête officiel SII (Logo + "Société Ivoirienne d'Investissement" + filet marine)
 * ainsi que le pied de page officiel (sur la 1re page et sur toutes les pages suivantes).
 *
 * @param {PDFDocument} doc
 * @param {{ titre?: string, sousTitre?: string }} [options]
 */
function appliquerPapeterieSii(doc, options = {}) {
    const pageW = doc.page.width;
    const logoPath = resoudreLogo();

    doc.save();
    if (logoPath) {
        try {
            doc.image(logoPath, 38, 14, { fit: [56, 46] });
        } catch {}
    }

    const titleX = logoPath ? 104 : 36;
    doc.font('Times-Roman').fontSize(25).fillColor(SII_NAVY)
       .text(SII_NOM_OFFICIEL, titleX, 24, { width: pageW - titleX - 24, align: 'left', lineBreak: false });

    // Filet horizontal épais Bleu Marine
    doc.rect(18, 66, pageW - 36, 3.5).fill(SII_NAVY);
    doc.restore();

    // Pied de page sur la première page + toutes les pages suivantes
    dessinerPiedDePageSii(doc);
    if (!doc._siiFooterBound) {
        doc._siiFooterBound = true;
        doc.on('pageAdded', () => {
            dessinerPiedDePageSii(doc);
        });
    }

    doc.x = doc.page.margins.left;
    doc.y = 104;

    if (options.titre) {
        dessinerTitreEncadre(doc, options.titre, 110);
    }

    if (options.sousTitre) {
        doc.font('Times-Italic').fontSize(9.5).fillColor('#475569')
           .text(options.sousTitre, doc.page.margins.left, doc.y - 18, {
               width: pageW - doc.page.margins.left - doc.page.margins.right,
               align: 'center'
           });
        doc.moveDown(1.2);
    }

    // Police par défaut du corps : Times-Roman 12pt noir, conforme au modèle officiel
    doc.font('Times-Roman').fontSize(12).fillColor('#000000');
}

module.exports = {
    SII_NAVY,
    SII_NOM_OFFICIEL,
    SII_MENTIONS_PIED,
    appliquerPapeterieSii,
    dessinerTitreEncadre,
    dessinerPiedDePageSii
};

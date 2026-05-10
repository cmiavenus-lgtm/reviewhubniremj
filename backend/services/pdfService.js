const PDFParser = require('pdf2json');

const parsePDF = (filePath) => {
    return new Promise((resolve, reject) => {
        const pdfParser = new PDFParser();
        
        pdfParser.on('pdfParser_dataReady', (pdfData) => {
            const text = pdfData.Pages.map(page =>
                page.Texts.map(t =>
                    decodeURIComponent(t.R.map(r => r.T).join(''))
                ).join(' ')
            ).join('\n');
            resolve(text);
        });
        
        pdfParser.on('pdfParser_dataError', (error) => {
            reject(error);
        });
        
        pdfParser.loadPDF(filePath);
    });
};

module.exports = { parsePDF };

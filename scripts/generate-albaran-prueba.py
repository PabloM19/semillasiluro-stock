"""Genera un albarán ficticio usando texto PDF, sin librerías externas."""
from pathlib import Path

target = Path(__file__).resolve().parents[1] / 'public/iluro/albaran-demo.pdf'
rows = (
    (28, 750, 'Semillas Iluro'),
    (12, 704, 'ALBARAN DE PRUEBA - DOCUMENTO FICTICIO'),
    (12, 682, 'Albaran n: IL-DEMO-001'),
    (12, 660, 'Fecha: 08/12/2026'),
    (12, 617, 'Codigo | Descripcion | Cantidad'),
    (11, 591, 'H415 | Calabaza trompeta de Albenga, pack de 4 | 12'),
    (11, 568, 'H712 | Calabaza trompeta de Albenga, bandeja de 15 | 4'),
    (11, 545, 'H040 | Acelga verde penca blanca | 6'),
)
stream = '\n'.join(f'BT /F1 {size} Tf 58 {y} Td ({line}) Tj ET' for size,y,line in rows).encode()
objects = [
    b'<< /Type /Catalog /Pages 2 0 R >>',
    b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    b'<< /Length %d >>\nstream\n' % len(stream) + stream + b'\nendstream',
]
pdf = bytearray(b'%PDF-1.4\n')
offsets = []
for number,obj in enumerate(objects,1):
    offsets.append(len(pdf))
    pdf.extend(b'%d 0 obj\n' % number + obj + b'\nendobj\n')
xref = len(pdf)
pdf.extend(b'xref\n0 6\n0000000000 65535 f \n')
for offset in offsets:
    pdf.extend(b'%010d 00000 n \n' % offset)
pdf.extend(b'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n' % xref)
target.write_bytes(pdf)

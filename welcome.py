from reportlab.pdfgen import canvas
from reportlab.pdfbase.pdfdoc import PDFString
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
for key,name in [('regular','segoeui'),('bold','segoeuib'),('display','seguibl')]:
    pdfmetrics.registerFont(TTFont(key,'C:/Windows/Fonts/'+name+'.ttf'))
url='https://trackiee-climb-27.lumina-shop.workers.dev/'
pdf=canvas.Canvas('Trackiee-Welcome.pdf',pagesize=(540,810))
pdf.setTitle('Trackiee • Open your planner')
pdf.setSubject('Sign in, activate your account and install Trackiee')
import subprocess
from pathlib import Path
if not Path('tmp/pip.png').exists():
    subprocess.run(['node','render-pip.mjs'],check=True)
pdf.setAuthor('Trackiee')
ink='#0A2549'
blue='#075FE3'
muted='#385577'
ice='#E9F4FF'
white='#FFFFFF'
def text(x,y,t,size=14,font='regular',color=ink):
    pdf.setFillColor(HexColor(color))
    pdf.setFont(font,size)
    pdf.drawString(x,y,t)
def box(x,y,w,h,r,fill):
    pdf.setFillColor(HexColor(fill))
    pdf.roundRect(x,y,w,h,r,fill=1,stroke=0)
def line(x,y,x2,y2,col,w=1):
    pdf.setStrokeColor(HexColor(col))
    pdf.setLineWidth(w)
    pdf.setLineCap(1)
    pdf.line(x,y,x2,y2)
def link(rect,desc,target=url):
    pdf.linkURL(target,rect,relative=0,thickness=0,Contents=PDFString(desc),F=4,H='/I')
def arrow(x,y,color,down=False):
    if down:
        line(x,y+9,x,y-5,color,2.3)
        line(x-6,y+1,x,y-5,color,2.3)
        line(x+6,y+1,x,y-5,color,2.3)
        line(x-8,y-10,x+8,y-10,color,2.3)
    else:
        line(x-8,y-8,x+7,y+7,color,2.5)
        line(x-6,y+7,x+7,y+7,color,2.5)
        line(x+7,y-6,x+7,y+7,color,2.5)
box(0,0,540,810,0,'#EDF6FF')
pdf.drawImage('public/alpine.png',-57,589,663,221,mask='auto')
box(24,741,153,47,18,white)
pdf.drawImage('public/192.png',31,747,35,35,mask='auto')
text(74,757,'Trackiee',20,'display')
link((24,741,177,788),'Open Trackiee')
box(15,17,510,630,27,white)
pdf.drawImage('tmp/pip.png',355,597,155,155,mask='auto')
link((355,603,510,752),'Open your planner with Pip')
text(40,603,'Welcome to Trackiee',30,'display')
text(41,572,'Start with one habit today. Each checkmark moves Pip uphill.',14,'regular',muted)
link((38,563,352,622),'Start tracking')
box(40,483,460,66,18,blue)
text(62,520,'Open Trackiee',20,'bold',white)
text(62,498,url,12.4,'regular',white)
arrow(465,516,white)
link((40,483,500,549),'Open Trackiee in your browser')
def step(y,n,title,a,b):
    box(41,y-8,32,32,16,ice)
    text(52,y,str(n),14,'bold',blue)
    text(88,y,title,16,'bold')
    text(88,y-21,a,13.8,'regular',muted)
    text(88,y-40,b,13.8,'regular',muted)
line(57,346,57,215,'#DDEEFF',2)
step(373,1,'Activate your account','Sign in with Google or create an account with your email.','Enter the code from your purchase and tap Activate.')
step(309,2,'Add Trackiee to your home screen','On iPhone, open Trackiee in Safari and tap Share, then','Add to Home Screen. On Android, open the installed app.')
step(227,3,'Switch devices without losing progress','Wait for “Synced” in Settings, then sign in on your next','device with the same account. Your code is for first use only.')
box(32,34,476,108,18,ink)
text(49,111,'Buttons not responding?',16,'bold',white)
text(49,88,'Copy this link into Chrome or scan the QR code.',13,'regular','#D9EDFF')
text(49,59,url+'welcome',11.6,'bold','#8EDEFF')
line(49,55,49+pdfmetrics.stringWidth(url+'welcome','bold',11.6),55,'#8EDEFF',.65)
link((32,34,394,142),'Open the mobile guide',url+'welcome')
box(397,40,96,96,10,white)
qr=QrCodeWidget(url,barWidth=94,barHeight=94,barFillColor=HexColor(ink))
drawing=Drawing(94,94)
drawing.add(qr)
renderPDF.draw(drawing,pdf,398,41)
link((394,34,508,142),'Open the QR destination')
pdf.save()


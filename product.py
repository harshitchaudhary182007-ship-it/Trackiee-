from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader
from pathlib import Path
for n,f in [('R','segoeui'),('B','segoeuib'),('H','seguibl')]:
 pdfmetrics.registerFont(TTFont(n,'C:/Windows/Fonts/'+f+'.ttf'))
W,H=595,842
ink='#112746';blue='#0667E5';mid='#44617F';ice='#EDF6FF';white='#FFFFFF'
out=Path('output/pdf')
def txt(x,y,t,s=12,font='R',color=ink):
 c.setFillColor(HexColor(color));c.setFont(font,s);c.drawString(x,H-y,t)
 assert x+pdfmetrics.stringWidth(t,font,s)<W-12,t
def box(x,y,w,h,col=white,r=16):
 c.setFillColor(HexColor(col));c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)
def img(src,x,y,w,h,r=0):
 c.saveState()
 if r:
  p=c.beginPath();p.roundRect(x,H-y-h,w,h,r);c.clipPath(p,stroke=0)
 c.drawImage(src,x,H-y-h,width=w,height=h,mask='auto')
 c.restoreState()
def snap(name,x,y,w,phone=False):
 h=w*(844/390 if phone else 930/1280)
 box(x-4,y-4,w+8,h+8,ink if phone else white,22 if phone else 14)
 img('tmp/pdfs/'+name+'.png',x,y,w,h,18 if phone else 11)
def start(name):
 global c
 c=Canvas(str(out/(name+'.pdf')),pagesize=(W,H),pageCompression=1)
 c.setTitle(name.replace('-',' '));c.setAuthor('Trackiee')
def link(x,y,label,page,w):
 box(x,y,w,32,blue,16);txt(x+15,y+21,label,10,'B',white)
 c.linkRect(label,page,(x,H-y-32,x+w,H-y),relative=0,thickness=0)
def base(n,total,k,title,hero=False):
 c.bookmarkPage(k);c.addOutlineEntry(title,k)
 box(0,0,W,H,'#F2F7FF',0)
 if hero:
  img('public/alpine.png',0,0,W,204)
  c.saveState();c.setFillAlpha(.78);box(22,75,294,97,white,15);c.restoreState()
 img('public/192.png',35,28,29,29,8);txt(71,50,'Trackiee',18,'H')
 if not hero:txt(408,48,title.upper(),10,'B',blue)
 txt(36,815,'TRACKIEE    /    DIGITAL PLANNER',8,'B',mid);txt(524,815,f'0{n}   /   0{total}',9,'B',blue)
def item(x,y,n,title,lines):
 box(x,y,27,27,ice,13);txt(x+8,y+18,n,10,'B',blue);txt(x+39,y+17,title,13,'B')
 for j,line in enumerate(lines):txt(x+39,y+37+j*16,line,11,'R',mid)
start('Trackiee-Preview')
base(1,3,'cover','Overview',True)
txt(35,113,'Small steps.',34,'H');txt(35,153,'A clearer week.',34,'H',blue)
txt(36,238,'Your daily planner, focus timer and habit tracker in one place.',15,'B')
snap('home',36,263,523)
txt(36,669,'Example data shown throughout this preview.',9,'R',mid)
txt(36,707,'Start with one habit.',19,'B')
txt(36,729,'Pick a character, set a timer and check off your first small win.',12,'R',mid)
link(36,750,'See the calendar   ›','progress',133);link(181,750,'Explore the bundle   ›','bundle',148)
c.showPage()
base(2,3,'progress','Calendar & goals')
txt(35,111,'See what changed.',30,'H')
txt(36,140,'Choose a date to see your tasks, deadlines and daily totals.',13,'R',mid)
snap('calendar',36,165,523)
box(35,568,525,159)
item(50,582,'01','Follow a goal over time',['Set a target, choose a deadline and log progress. Switch the graph','between goals, completed habits, tasks, water and focus minutes.'])
item(50,653,'02','Keep a monthly snapshot',['Choose Print / PDF to save the month, your selected graph and the','day’s agenda. Review it when you plan the next month.'])
link(36,749,'Explore the bundle   ›','bundle',148);link(197,749,'Back to cover','cover',104)
c.showPage()
base(3,3,'bundle','What’s included')
txt(35,106,'Your week, your way.',29,'H')
snap('phoneDemo',39,145,189,True)
txt(260,172,'The digital planner',17,'B',blue)
for n,line in enumerate(['12 character icons and 6 badges','Goals with deadlines and charts','Focus sessions and a mood journal','Health, savings and a vision board','Optional sounds and animations']):
 txt(260,204+n*26,'•   '+line,12,'R',ink)
txt(260,359,'A fillable weekly PDF',17,'B',blue)
for n,line in enumerate(['Type your goals, check off habits and','reflect on your week. Save a fresh copy','each Monday or print it for your desk.']):
 txt(260,389+n*20,line,12,'R',mid)
txt(260,485,'No account needed.',14,'B')
txt(260,508,'Use the included HTML file on a computer.',11,'R',mid)
txt(260,526,'Phone preview shows the hosted layout.',11,'R',mid)
box(35,594,525,125)
txt(52,622,'Before you begin',14,'B')
for j,line in enumerate(['The desktop file works offline. The installable phone experience requires an','HTTPS website. Hosting and cloud sync are not included in the download.','Records stay in one browser. Clearing its data can erase your entries.']):
 txt(52,647+j*19,line,11,'R',mid)
link(36,749,'Back to cover','cover',104)
c.showPage();c.save()
start('Trackiee-Weekly')
base(1,2,'guide','Quick start',True)
txt(35,114,'Your first',31,'H');txt(35,151,'week together.',31,'H',blue)
txt(36,247,'Open the planner',19,'H')
box(35,268,525,287)
item(51,285,'01','On your computer',['Extract the ZIP and open Trackiee.html in a desktop browser. Keep it in','one folder and use the same browser and profile each time.'])
item(51,366,'02','Make it yours',['Open More, then Settings to add your name and word for the year.','On Today, choose Edit to change a habit and its character.'])
item(51,448,'03','Set a goal',['Open Goals and add a target, a step size and a deadline. Use + or – to','update today’s total. In Calendar, select a goal to see its daily history.'])
txt(36,597,'Prefer a paper week?',18,'B')
for j,line in enumerate(['Use the next page in a PDF reader that supports forms, or print it. Save a new','copy for each week. The PDF and app keep separate records. The app stores','entries locally, so save monthly reports before clearing browser data.']):
 txt(36,624+19*j,line,12,'R',mid)
link(36,705,'Open my weekly sheet   ›','sheet',164)
c.showPage()
base(2,2,'sheet','Weekly planner')
txt(35,112,'My week',28,'H');txt(339,93,'WEEK OF',9,'B',blue)
def field(name,x,y,w,h=23,multi=False):
 c.acroForm.textfield(name=name,tooltip=name,x=x,y=H-y-h,width=w,height=h,borderWidth=0,fillColor=HexColor(ice),textColor=HexColor(ink),fontName='Helvetica',fontSize=11,maxlen=135 if multi else int(w/6.2),fieldFlags='multiline' if multi else '')
def tick(name,x,y):
 c.acroForm.checkbox(name=name,tooltip=name,x=x,y=H-y-16,size=16,checked=False,buttonStyle='check',borderWidth=1,borderColor=HexColor('#9ABCEB'),fillColor=HexColor(white),textColor=HexColor(blue),forceBorder=True)
field('Week of',339,100,216)
box(35,144,525,162);txt(51,173,'Three goals',15,'B')
txt(367,173,'TARGET',9,'B',blue);txt(461,173,'ACTUAL',9,'B',blue)
for j in range(3):
 y=189+34*j;tick('Goal done '+str(j+1),53,y+3);field('Goal '+str(j+1),82,y,271);field('Target '+str(j+1),366,y,80);field('Actual '+str(j+1),460,y,81)
box(35,323,525,243);txt(51,354,'Daily habits',15,'B')
days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
for j,d in enumerate(days):txt(252+j*43,354,d,10,'B',blue)
for j in range(5):
 y=371+j*37;field('Habit '+str(j+1),51,y,183)
 for m,d in enumerate(days):tick('Habit '+str(j+1)+' '+d,255+m*43,y+4)
box(35,582,525,159);txt(51,611,'One win to remember',13,'B');txt(310,611,'Next week I’ll try',13,'B')
field('Weekly win',51,626,230,97,True);field('Next week',310,626,231,97,True)
link(35,756,'Quick start','guide',93)
c.showPage();c.save()
for f in out.glob('Trackiee-*.pdf'):
 doc=PdfReader(f);fields=doc.get_fields() or {}
 widgets=[a.get_object() for p in doc.pages for a in p.get('/Annots',[]) if a.get_object().get('/Subtype')=='/Widget']
 print(f,len(doc.pages),len(fields),len(widgets))
 if 'Weekly' in str(f):
  assert len(fields)==len(widgets)==55 and all(w['/T'] in fields and '/AP' in w for w in widgets)




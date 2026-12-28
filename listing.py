from product import *
import product as p
from reportlab.lib.utils import ImageReader
p.W=1000
p.H=750
c=p.c=Canvas("tmp/pdfs/cover.pdf",pagesize=(1000,750))
box(0,0,1000,750,'#eaf4ff',0)
img('public/alpine.png',0,0,1000,333)
img('public/192.png',49,42,54,54,15)
txt(117,83,'Trackiee',36,'H')
txt(46,172,'The daily planner',56,'H')
txt(50,220,'Habit tracker, goal charts & fillable weekly PDF',24,'B',ink)
snap('home',48,267,610)
snap('phoneDemo',702,164,250,True)
c.showPage();c.save()


# Builds Candlebook fill-in PDF forms (AcroForm text fields), letter size.
import sys
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
NAVY=HexColor('#14202B'); ORANGE=HexColor('#F97316'); GREY=HexColor('#77756e'); LINE=HexColor('#c9c4b8'); FILL=HexColor('#FFF8F1')
W,H=letter; M=48

class Form:
    def __init__(s, path, title, subtitle):
        s.c=canvas.Canvas(path, pagesize=letter); s.title=title; s.sub=subtitle; s.page=0; s.n=0
        s.c.setTitle(title); s.c.setAuthor('Candlebook, Bates Russell Creative LLC'); s.c.setSubject('Fill-in form. Save or print.')
        s.new_page()
    def new_page(s):
        if s.page: s.footer(); s.c.showPage()
        s.page+=1; c=s.c
        c.setFillColor(NAVY); c.rect(0,H-56,W,56,fill=1,stroke=0)
        c.setFillColor(ORANGE); c.rect(M,H-40,6,22,fill=1,stroke=0)
        c.setFillColor(white); c.setFont('Helvetica-Bold',17); c.drawString(M+14,H-34,s.title)
        c.setFont('Helvetica',9); c.drawRightString(W-M,H-33,'Candlebook  ·  candlebook.app')
        s.y=H-78
        if s.page==1:
            c.setFillColor(GREY); c.setFont('Helvetica',9.5)
            for line in s.sub: c.drawString(M,s.y,line); s.y-=13
            s.y-=0
    def footer(s):
        c=s.c; c.setFillColor(GREY); c.setFont('Helvetica',7.5)
        c.drawString(M,24,'Fill in on a computer (type in the boxes, then Save) or print and write by hand. Keep a printed copy in your kit.')
        c.drawRightString(W-M,24,f'Page {s.page}  ·  © 2026 William Russell')
    def need(s,h):
        if s.y-h<44: s.new_page()
    def heading(s,t):
        s.need(90); c=s.c; s.y-=12
        c.setFillColor(NAVY); c.setFont('Helvetica-Bold',12.5); c.drawString(M,s.y,t)
        c.setStrokeColor(ORANGE); c.setLineWidth(1.2); c.line(M,s.y-4,W-M,s.y-4); s.y-=18
    def note(s,t):
        c=s.c; s.y-=10; c.setFillColor(GREY); c.setFont('Helvetica-Oblique',8.5)
        s.need(14); c.drawString(M,s.y,t); s.y-=14
    def field(s,x,y,w,h,multi=False,tip=''):
        s.n+=1
        s.c.acroForm.textfield(name=f'f{s.n:03d}',tooltip=tip or f'Field {s.n}',x=x,y=y,width=w,height=h,
            borderColor=LINE,fillColor=FILL,textColor=NAVY,forceBorder=True,borderWidth=0.8,
            fontName='Helvetica',fontSize=0 if multi else 10,fieldFlags='multiline' if multi else '')
    def rows(s,labels,lw=190,h=18):
        for lab in labels:
            s.need(h+6); c=s.c
            c.setFillColor(NAVY); c.setFont('Helvetica',9.5); c.drawString(M,s.y-h+6,lab)
            s.field(M+lw,s.y-h,W-2*M-lw,h,tip=lab); s.y-=h+4
    def table(s,cols,nrows,h=30):
        widths=[w for _,w in cols]; tot=sum(widths); scale=(W-2*M)/tot; widths=[w*scale for w in widths]
        s.need(18+h); c=s.c; x=M
        c.setFillColor(NAVY); c.setFont('Helvetica-Bold',8.5)
        for (lab,_),w in zip(cols,widths): c.drawString(x+2,s.y-10,lab); x+=w
        s.y-=15
        for r in range(nrows):
            s.need(h+3); x=M
            for (lab,_),w in zip(cols,widths): s.field(x+1,s.y-h,w-3,h,multi=True,tip=f'{lab}, row {r+1}'); x+=w
            s.y-=h+3
        s.y-=4
    def box(s,label,h=60):
        s.need(h+16); c=s.c; c.setFillColor(NAVY); c.setFont('Helvetica',9.5); c.drawString(M,s.y-10,label); s.y-=14
        s.field(M,s.y-h,W-2*M,h,multi=True,tip=label); s.y-=h+8
    def save(s): s.footer(); s.c.save()

def family_plan(p):
    f=Form(p,'Family emergency plan',['Fill this in together, print a copy for everyone, and keep one in your kit. Review it once a year.',
      'Text, don\'t call: in a disaster, texts often get through when calls won\'t.',
      'Keep ID numbers, account numbers and passwords off this page.'])
    f.heading('Our plan')
    f.rows(['Out-of-town contact','Their phone and email','Meeting place: outside our home','Meeting place: in our neighborhood',
            'Meeting place: outside our town','Where we\'d evacuate to','Local emergency radio station'])
    f.heading('Household members')
    f.table([('Name',22),('Cell phone',18),('School or work, and its phone',30),('Medical needs and medicines',30)],5,h=23)
    f.heading('Important numbers')
    f.rows(['Doctor and pharmacy','Vet','Insurance (home, car, health)','Utilities (power, gas, water)','Neighbor we can count on'])
    f.heading('Where things are')
    f.rows(['Emergency kit','Gas, water and electric shutoffs','Copies of IDs and papers','Our Candlebook drive'])
    f.save()

def medical(p):
    f=Form(p,'Our medical and document sheet',['Keep it private: store it with your emergency papers, not on the fridge. Update it when medicines change.'])
    f.heading('Each person')
    f.table([('Name',20),('Medicines and doses',32),('Allergies',20),('Conditions, devices',28)],6,h=34)
    f.heading('Care')
    f.rows(['Doctor(s) and phone','Pharmacy and phone','Vet and phone'])
    f.heading('Insurance and documents')
    f.rows(['Health insurance company, member numbers','Home or renters insurance, policy, claims phone','Car insurance company, policy number',
            'Where we keep IDs, passports, birth certificates','Copies kept with (trusted person or place)'],lw=230)
    f.note('Anyone who has this file or the drive can read it. Keep it somewhere safe.')
    f.save()

def outage_notes(p):
    f=Form(p,'Our outage notes',['Money, power and radio: the details you\'ll want when the power and internet are out.'])
    f.heading('Money')
    f.rows(['Emergency cash kept in','Bank phone','Credit card phone','Insurance claims phone'])
    f.note('FEMA help only through DisasterAssistance.gov or 1-800-621-3362. FEMA never charges for help or inspections.')
    f.heading('Power')
    f.rows(['Laptop battery lasts about (hours, Candlebook running)','Power bank or power station, where kept','Car charger or inverter, where kept'],lw=250)
    f.heading('Radio')
    f.rows(['Our area\'s main news station','Our NOAA weather radio channel (MHz)','Our family walkie-talkie channel and privacy code','Check-in times'],lw=250)
    f.box('Other notes',80)
    f.save()

if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else '.'
    family_plan(f'{out}/candlebook-family-plan.pdf'); medical(f'{out}/candlebook-medical-and-documents.pdf'); outage_notes(f'{out}/candlebook-outage-notes.pdf')

"""Produce the two quantitative figures. Run after check.py. Matplotlib 3.8+."""
from pathlib import Path
import csv, re
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import PercentFormatter
here=Path(__file__).resolve().parent
out=here.parent/'figures'
out.mkdir(exist_ok=True)
def load(name):
    with (here/'results'/name).open(encoding='utf-8') as f:return list(csv.DictReader(f))
def export(fig,name):
    fig.savefig(out/(name+'.pdf'),metadata={'Title':name,'Author':'','CreationDate':None,'ModDate':None})
    fig.savefig(out/(name+'.eps'),format='eps',dpi=600)
    plt.close(fig)
ink='#142B35';teal='#00685D';red='#A44319';grey='#51616B';grid='#D3DDE0'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'axes.labelcolor':ink,'axes.edgecolor':grey,
                     'xtick.color':grey,'ytick.color':grey,'text.color':ink,'pdf.fonttype':42,'ps.fonttype':42,
                     'axes.spines.top':False,'axes.spines.right':False})
subset=load('subsets.csv')
selected=load('rarefaction.csv')
fig=plt.figure(figsize=(6.5,6.4))
for j,(m,color,title,marker) in enumerate([(8,teal,'TNT indices','A'),(16,red,'Shifted indices','B')]):
    row=selected[j]
    assert int(row['m'])==m
    # Draw the data-derived four-tip restriction. Restriction is pectinate in both cases.
    taxa=re.findall('[A-Za-z]+',row['induced_tree'])
    assert len(taxa)==4 and taxa[0]=='Marasuchus'
    ax=fig.add_axes([.025+j*.505,.635,.462,.345])
    ax.axis('off');ax.set_xlim(-.12,5.55);ax.set_ylim(-.92,4.8)
    ax.text(0,4.45,marker,weight='bold',size=12)
    ax.text(.58,4.45,title,weight='bold',size=10.5,color=color)
    ax.text(.58,3.82,f'{m} trees, {row["strict"]} strict clades',color=grey)
    for k,(x,y0,y1) in enumerate([(.25,1.25,3),(1.03,.5,2),(1.81,0,1)]):
        ax.plot([x,x],[y0,y1],c=ink,lw=1.4)
        if k<2:ax.plot([x,x+.78],[y0,y0],c=ink,lw=1.4)
    for k,(label,x) in enumerate(zip(taxa,[.25,1.03,1.81,1.81])):
        y=3-k
        c=color if label=='Chilesaurus' else ink
        ax.plot([x,2.62],[y,y],color=c,lw=1.5)
        ax.text(2.82,y,label,va='center',fontstyle='italic',color=c,size=9.0,weight='bold' if label=='Chilesaurus' else 'normal')
    ax.text(.06,-.84,'Sister group in full trees',color=grey,fontsize=8.6)
    ax.text(5.49,-.84,row['sister_size']+' tips',ha='right',weight='bold',color=color)
fig.text(.026,.575,'C',weight='bold',size=12)
fig.text(.07,.575,'Strict consensus of uniformly sampled subsets',weight='bold',size=10.5)
for j,(m,color) in enumerate([(8,teal),(16,red)]):
    ax=fig.add_axes([.13,.33-.222*j,.82,.18])
    data=[r for r in subset if int(r['m'])==m]
    x=np.array([int(r['strict']) for r in data]); y=np.array([float(r['proportion']) for r in data])
    mean=float(selected[j]['expected']);actual=int(selected[j]['strict'])
    ax.bar(x,y,width=.86,color=color,zorder=3)
    ax.axvline(mean,color=ink,lw=1.15,ls='--',zorder=5)
    ax.axvline(actual,color=ink,lw=1.35,zorder=5)
    ax.set_xlim(27.1,60.7);ax.set_ylim(0,.32);ax.set_yticks([0,.1,.2,.3])
    ax.yaxis.set_major_formatter(PercentFormatter(1,decimals=0))
    ax.set_xticks([28,32,36,40,44,48,52,55,60]);ax.grid(axis='y',color=grid,lw=.6,zorder=0)
    ax.tick_params(length=2,labelsize=8.3)
    ax.text(mean+2.0,.273,f'Mean {mean:.2f}',fontsize=8.5)
    ax.text(actual-.5,.273,'Selected 55',ha='right',weight='bold',fontsize=8.5)
    ax.text(59.95,.15,'m = '+str(m),ha='right',fontsize=9,color=color,weight='bold')
    if not j:ax.tick_params(labelbottom=False)
    else:ax.set_xlabel('Internal clades shared by every tree in the subset',labelpad=7)
fig.text(.019,.308,'Proportion of subsets',rotation=90,ha='center',va='center')
export(fig,'fig3')
runs=load('seeds.csv');pairs=load('overlap.csv')
purple='#5B4A8A'
fig=plt.figure(figsize=(6.5,5.15))
for j,(key,name,color) in enumerate([('Gonkoken','Gonkoken',ink),('Stegouros_R','Stegouros (R)',teal),('Stegouros_F','Stegouros (F)',red),('Atacamatitan','Atacamatitan',purple)]):
    left=.095+.228*j
    ax=fig.add_axes([left,.535,.186,.323])
    data=[r for r in runs if r['dataset']==key]
    pv=[r for r in pairs if r['dataset']==key]
    idx={int(r['seed']):k for k,r in enumerate(data)}
    assert len(data)==3 and len(pv)==3
    labels=[r['seed'] for r in data]
    ax.text(.5,1.23,name,ha='center',transform=ax.transAxes,color=color,weight='bold',fontsize=10.5)
    ax.text(.5,1.065,data[0]['steps']+' steps',ha='center',transform=ax.transAxes,fontsize=9)
    ax.set_xlim(-.55,2.55);ax.set_ylim(-.55,2.55);ax.set_aspect('equal')
    for r in pv:
        a,b=idx[int(r['seed1'])],idx[int(r['seed2'])]
        for i,k,v in [(a,b,r['same_trees']),(b,a,r['shared_strict'])]:
            ax.add_patch(plt.Rectangle((i-.48,k-.48),.96,.96,facecolor=color if i>k else '#E4ECEE',edgecolor='none'))
            ax.text(i,k,v,ha='center',va='center',color='white' if i>k else ink,weight='bold',size=10)
    for i in range(3):ax.text(i,i,'–',ha='center',va='center',color=grey)
    ax.set_xticks(range(3),labels);ax.set_yticks(range(3),labels);ax.invert_yaxis()
    for side in ax.spines:ax.spines[side].set_visible(False)
    ax.tick_params(length=0,labelsize=9,pad=2);ax.set_xlabel('Seed',labelpad=2)
    if not j:ax.set_ylabel('Seed',labelpad=2)
    ax=fig.add_axes([left,.095,.186,.267])
    cats=['Within runs','Medoids']
    for x,vals,mark in [(0,[float(r['mean_RF_unrounded']) for r in data],'o'),(1,[float(r['RF_medoid']) for r in pv],'D')]:
        ax.scatter(np.array([x-.115,x,x+.115]),vals,s=25,marker=mark,color=color,zorder=4)
    ax.set_axisbelow(True);ax.grid(axis='y',color=grid,lw=.7)
    ax.set_ylim(-.035,.81);ax.set_xlim(-.45,1.45);ax.set_yticks([0,.2,.4,.6,.8])
    ax.set_xticks([0,1],cats);ax.tick_params(labelsize=8.2,length=2)
    if not j:ax.set_ylabel('Normalised RF',labelpad=4)
    else:ax.set_yticklabels([])
fig.text(.014,.946,'A',weight='bold',size=12)
fig.text(.12,.462,'Dark cells   Shared strict clades',weight='bold',color=teal,fontsize=9)
fig.text(.56,.462,'Light cells   Identical trees',weight='bold',color=grey,fontsize=9)
fig.text(.014,.404,'B',weight='bold',size=12)
fig.text(.095,.404,'Within-run mean distance and between-run medoid distance',fontsize=9.5,weight='bold')
export(fig,'fig4')

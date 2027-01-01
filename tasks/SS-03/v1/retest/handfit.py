# Circle fits to outline points read by eye from views.png (panel pixels, centre 300,300) and arsia.png.
# Monte Carlo: 0.1-0.15 deg reading error, random dropping of a third of the points.
import numpy as np,math
rng=np.random.default_rng(5)
def fit(P):
    A=np.c_[2*P,np.ones(len(P))];s=np.linalg.lstsq(A,(P**2).sum(1),rcond=None)[0];return np.array([s[0],s[1],math.sqrt(max(0,s[2]+s[0]**2+s[1]**2))])
D={'Copernicus outer terrace':(100,.5,.1,[(165,270),(163,320),(178,215),(450,250),(452,300),(430,205),(165,350)]),
 'Copernicus inner terrace':(100,.5,.1,[(207,250),(207,325),(218,370),(195,235),(400,240),(400,345),(383,205),(390,370)]),
 'Lyot inner ring (dark)':(600/7,1,.12,[(225,350),(245,400),(290,420),(340,415),(375,380),(397,310),(390,250),(370,225)]),
 'Arsia inner disc edge':(75,1,.15,[(205,340),(203,380),(222,420),(245,270),(300,262),(350,290),(375,345),(330,440)]),
 'Arsia bright outer arc':(75,1,.15,[(125,330),(135,370),(160,410),(190,447),(215,468),(135,270),(160,230),(195,200)])}
for n,(s,lim,e,p) in D.items():
    P=np.array(p,float);P=np.c_[(P[:,0]-300)/s,(300-P[:,1])/s];b=fit(P);M=[]
    for _ in range(3000):
        k=rng.permutation(len(P))[:max(5,len(P)*2//3)];M.append(fit(P[k]+rng.normal(0,e,(len(k),2))))
    M=np.array(M);o=np.hypot(M[:,0],M[:,1]);print(f'{n:26} limit {lim}: E{b[0]:+.2f} N{b[1]:+.2f} |{math.hypot(*b[:2]):.2f}| r{b[2]:.2f}; MC offset 5/50/95% {np.percentile(o,5):.2f}/{np.median(o):.2f}/{np.percentile(o,95):.2f}; inside limit {(o<=lim).mean()*100:.0f}%')

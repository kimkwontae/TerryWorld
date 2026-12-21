// Orthographic toy renderer. Model space is right/down/toward the viewer.
// Each surface is a rounded cuboid (ellipsoids and pill shapes included).
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
struct V {
    float x,y,z;
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(float a)const{return {a*x,a*y,a*z};}
    float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
    V unit()const{return *this*(1/sqrtf(max(1e-15f,dot(*this))));}
};
struct Vertex{V p,n;};
struct Surface{float z=-1e8f; V normal, rgb;};
int w,h,aa;
vector<Surface> pixels;
void triangle(Vertex a,Vertex b,Vertex c,V rgb){
    V u=b.p-a.p,v=c.p-a.p;
    float det=u.x*v.y-u.y*v.x;
    if(abs(det)<1e-7f)return;
    int x0=max(0,(int)min({a.p.x,b.p.x,c.p.x})),y0=max(0,(int)min({a.p.y,b.p.y,c.p.y}));
    int x1=min(w-1,(int)max({a.p.x,b.p.x,c.p.x})),y1=min(h-1,(int)max({a.p.y,b.p.y,c.p.y}));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
        float dx=x+.5f-a.p.x,dy=y+.5f-a.p.y;
        float s=(dx*v.y-dy*v.x)/det,t=(dy*u.x-dx*u.y)/det;
        if(s<-.0001f||t<-.0001f||s+t>1.0001f)continue;
        float z=a.p.z+s*u.z+t*v.z;
        auto &out=pixels[y*w+x];
        if(z<=out.z)continue;
        out={z,(a.n*(1-s-t)+b.n*s+c.n*t).unit(),rgb};
    }
}
V readV(){
    V v;
    if(scanf("%f%f%f",&v.x,&v.y,&v.z)!=3)exit(2);
    return v;
}
void model(){
    V center=readV(),d=readV(),r=readV(),color=readV();
    V X=readV(),Y=readV(),Z=readV();
    float taper;
    if(scanf("%f",&taper)!=1)exit(2);
    auto rot=[&](V v){return X*v.x+Y*v.y+Z*v.z;};
    int k=clamp(int(sqrtf(max({d.x,d.y,d.z}))*1.35f),3,15);
    // Separate octants give straight faces between the rounded corners.
    vector<Vertex> row(4*(k+1)),last(row);
    for(int j=0;j<2*(k+1);j++){
        float lat=(j/(k+1)+float(j%(k+1))/k-1)*1.5707963268f;
        int sy=j<=k?-1:1;
        for(int i=0;i<(int)row.size();i++){
            int q=i/(k+1);
            float lon=(q+float(i%(k+1))/k)*1.5707963268f;
            V n={cosf(lon)*cosf(lat),sinf(lat),sinf(lon)*cosf(lat)};
            V p={n.x*r.x+(q==0||q==3?1:-1)*(d.x-r.x),
                 n.y*r.y+sy*(d.y-r.y),n.z*r.z+(q<2?1:-1)*(d.z-r.z)};
            n={n.x/r.x,n.y/r.y,n.z/r.z};
            float f=1+taper*p.y/d.y;
            n.y=n.y*f-taper*(p.x*n.x+p.z*n.z)/d.y;
            p.x*=f;p.z*=f;
            row[i]={(rot(p)+center)*float(aa),rot(n).unit()};
        }
        if(j)for(int i=0;i<(int)row.size();i++){
            int b=(i+1)%row.size();
            triangle(last[i],last[b],row[i],color);
            triangle(row[i],last[b],row[b],color);
        }
        if(j==0||j==2*k+1){
            // Close the flat caps between the four rounded corners.
            triangle(row[0],row[k+1],row[2*(k+1)],color);
            triangle(row[0],row[2*(k+1)],row[3*(k+1)],color);
        }
        last.swap(row);
    }
}
void surface(){
    int rows,cols;
    if(scanf("%d%d",&rows,&cols)!=2)exit(2);
    V color=readV();
    vector<Vertex> row(cols),last(cols);
    for(int j=0;j<rows;j++){
        for(int i=0;i<cols;i++){
            row[i]={readV()*float(aa),readV()};
            if(i&&j){
                triangle(last[i-1],last[i],row[i-1],color);
                triangle(row[i-1],last[i],row[i],color);
            }
        }
        last.swap(row);
    }
}
int main(){
    int count,surfaces;
    float radius;
    if(scanf("%d%d%d%d%f%d",&w,&h,&aa,&count,&radius,&surfaces)!=6)return 1;
    w*=aa;h*=aa;radius*=aa;
    pixels.resize(w*h);
    while(count--)model();
    while(surfaces--)surface();
    V light=V{-.48f,-.78f,.62f}.unit(),halfway=(light+V{0,0,1}).unit();
    V samples[32];
    for(int i=0;i<32;i++){
        float d=radius*(.07f+.93f*i/31);
        samples[i]={roundf(d*cosf(2.4f*i)),roundf(d*sinf(2.4f*i)),0};
    }
    vector<unsigned char> data;
    for(int y=0;y<h;y+=aa)for(int x=0;x<w;x+=aa){
        V total={};int hits=0;
        for(int j=y;j<y+aa;j++)for(int i=x;i<x+aa;i++){
            auto &p=pixels[j*w+i];
            if(p.z<-1e7)continue;
            hits++;
            V n=p.normal;
            float ao=0,shade=0;
            for(V offset:samples){
                int a=i+int(offset.x),b=j+int(offset.y);
                if(a<0||a>=w||b<0||b>=h)continue;
                offset.z=pixels[b*w+a].z-p.z;
                float dist=offset.dot(offset);
                if(dist<.1f||offset.z<-radius*3)continue;
                float occ=max(0.f,n.dot(offset)/sqrtf(dist)-.04f);
                ao+=occ/(1+.35f*dist/(radius*radius));
                if(offset.x<0&&offset.y<0&&offset.z>0)shade+=occ;
            }
            float diffuse=max(0.f,n.dot(light)),spec=max(0.f,n.dot(halfway));
            float rim=powf(1-clamp(n.z,0.f,1.f),3.f);
            float occlusion=max(.52f,1-ao*.034f-shade*.012f);
            float brightness=(.81f+.235f*diffuse-.089f*n.y+.036f*n.z)*occlusion;
            float shine=(powf(spec,19)*24+powf(spec,80)*17+rim*23)*occlusion;
            total=total+p.rgb*brightness+V{shine+diffuse*3,shine,shine+max(0.f,n.y)*10};
        }
        total=total*(1.f/max(hits,1));
        for(float c:{total.x,total.y,total.z})data.push_back((unsigned char)clamp(c,0.f,255.f));
        data.push_back(255*hits/(aa*aa));
    }
    fwrite(data.data(),1,data.size(),stdout);
}

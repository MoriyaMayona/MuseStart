#include <cassert>
#include <iostream>
#include "../firmware/DrumController/Controls.h"
int main(){
 EncoderSteps e(3);int sum=0;
 for(int n=0;n<10;n++)for(auto s:{2,0,1,3})sum+=e.update(s);
 assert(sum==10);
 for(int n=0;n<10;n++)for(auto s:{1,0,2,3})sum+=e.update(s);
 assert(sum==0);
 EncoderSteps bounce(3);sum=0;
 for(auto s:{2,3,2,0,2,0,1,3})sum+=bounce.update(s);
 assert(sum==1);
 EncoderSteps bad(3);assert(bad.update(0)==0);assert(bad.update(3)==0);
 EncoderSteps half(3,2);sum=0;for(auto s:{2,0,1,3})sum+=half.update(s);assert(sum==2);
 PressEdge b(true);assert(!b.update(false,1));assert(!b.update(true,10));assert(!b.update(false,15));assert(!b.update(false,39));assert(b.update(false,40));assert(!b.update(false,500));assert(!b.update(true,501));assert(!b.update(true,526));assert(!b.update(false,530));assert(b.update(false,555));
 PressEdge held(false);assert(!held.update(false,100));
 PressEdge wrap(true);assert(!wrap.update(false,0xfffffff0));assert(wrap.update(false,10));
 std::cout<<"PASS quadrature direction, 10 detents, bounce, invalid pairs, half steps, debounce, hold, boot-held, millis wrap\n";
}

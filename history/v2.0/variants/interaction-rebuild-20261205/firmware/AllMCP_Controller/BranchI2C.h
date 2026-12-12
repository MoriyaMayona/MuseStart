#pragma once
#include <Arduino.h>
// Isolated extra branches use software open-drain I2C; Wire remains fixed on 40/41.
class BranchI2C {
 int sda=-1,scl=-1;uint8_t address=0,tx[8],rx[8];int count=0,index=0;bool good=true;
 void low(int pin){digitalWrite(pin,LOW);pinMode(pin,OUTPUT_OPEN_DRAIN);}
 void release(int pin){pinMode(pin,INPUT_PULLUP);}
 bool high(){release(scl);uint32_t t=micros();while(!digitalRead(scl)){if(uint32_t(micros()-t)>2000){good=false;return false;}}delayMicroseconds(5);return true;}
 void start(){release(sda);high();low(sda);delayMicroseconds(5);low(scl);}
 void stop(){low(sda);high();release(sda);delayMicroseconds(5);}
 bool send(uint8_t v){for(int i=7;i>=0;i--){if(v&(1<<i))release(sda);else low(sda);delayMicroseconds(5);high();low(scl);}release(sda);delayMicroseconds(5);high();bool ack=!digitalRead(sda);low(scl);return ack&&good;}
 uint8_t receive(bool ack){uint8_t v=0;release(sda);for(int i=0;i<8;i++){delayMicroseconds(5);high();v=(v<<1)|digitalRead(sda);low(scl);}if(ack)low(sda);else release(sda);delayMicroseconds(5);high();low(scl);release(sda);return v;}
public:
 bool begin(int a,int b,uint32_t){sda=a;scl=b;release(sda);release(scl);good=true;return true;}
 void end(){if(sda>=0){release(sda);release(scl);}}
 void setTimeOut(int){}
 void beginTransmission(uint8_t a){address=a;count=0;good=true;}
 void write(uint8_t v){if(count<8)tx[count++]=v;else good=false;}
 uint8_t endTransmission(bool finish=true){start();bool ack=send(address<<1);for(int i=0;i<count&&ack;i++)ack=send(tx[i]);if(finish||!ack)stop();return ack?0:2;}
 int requestFrom(uint8_t a,uint8_t n){good=true;start();if(n>8||!send((a<<1)|1)){stop();return 0;}for(int i=0;i<n;i++)rx[i]=receive(i<n-1);stop();index=0;return good?n:0;}
 int read(){return rx[index++];}
};

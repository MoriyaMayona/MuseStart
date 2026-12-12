#include <Arduino.h>
#include <Wire.h>
// UART connector: USB CDC On Boot Disabled. Serial Monitor 115200.
constexpr int SDA_PIN=36,SCL_PIN=37;
bool busOK=false,ready=false,haveState=false;
uint8_t address=0;uint16_t previous=0;
uint32_t lastRead=0,lastReport=0,lastRetry=0,reads=0,failures=0;
bool writeReg(uint8_t reg,uint8_t value){Wire.beginTransmission(address);Wire.write(reg);Wire.write(value);return Wire.endTransmission()==0;}
bool readReg(uint8_t reg,uint8_t &value){Wire.beginTransmission(address);Wire.write(reg);uint8_t error=Wire.endTransmission(false);if(error){Serial.printf("READ ERROR reg=0x%02X code=%u\n",reg,error);return false;}if(Wire.requestFrom(address,uint8_t(1))!=1){Serial.printf("READ SHORT reg=0x%02X\n",reg);return false;}value=Wire.read();return true;}
bool pins(uint16_t &value){uint8_t a,b;if(!readReg(0x12,a)||!readReg(0x13,b))return false;value=a|(uint16_t(b)<<8);return true;}
void show(uint16_t value){Serial.printf("GPIOA=0x%02X GPIOB=0x%02X | PA0..7=",value&255,value>>8);for(int i=0;i<8;i++)Serial.print((value>>i)&1);Serial.print(" PB0..7=");for(int i=8;i<16;i++)Serial.print((value>>i)&1);Serial.println(" (1=HIGH,0=LOW)");}
void initialize(){
 ready=false;haveState=false;
 if(busOK)Wire.end();
 busOK=Wire.begin(SDA_PIN,SCL_PIN,100000);Wire.setTimeOut(30);
 Serial.printf("\nSCAN SDA=%d SCL=%d speed=100kHz bus=%s\n",SDA_PIN,SCL_PIN,busOK?"OK":"FAILED");
 if(!busOK)return;
 int found=0;
 for(int a=0x20;a<=0x27;a++){Wire.beginTransmission(a);int code=Wire.endTransmission();Serial.printf("  0x%02X result=%d%s\n",a,code,code==0?" FOUND":"");if(code==0){address=a;found++;}}
 if(found!=1){Serial.printf("NOT READY: detected=%d (expected exactly 1) SDA-level=%d SCL-level=%d\n",found,digitalRead(SDA_PIN),digitalRead(SCL_PIN));return;}
 // Register layout assumes BANK=0, as in the previously verified program.
 // Never write to IODIR before confirming the reset-default layout after power cycling.
 uint8_t iocon;if(!readReg(0x0A,iocon))return;
 Serial.printf("IOCON at 0x0A = 0x%02X; requires power-on BANK=0\n",iocon);
 if(iocon&0x80){Serial.println("Unexpected BANK bit: power-cycle MCP and retry; no GPIO configuration written.");return;}
 if(!(writeReg(0x0A,0)&&writeReg(0x00,255)&&writeReg(0x01,255)&&writeReg(0x02,0)&&writeReg(0x03,0)&&writeReg(0x0C,255)&&writeReg(0x0D,255))){Serial.println("INIT WRITE FAILED");return;}
 const uint8_t regs[]={0x00,0x01,0x02,0x03,0x0C,0x0D};
 const uint8_t expected[]={255,255,0,0,255,255};
 for(int i=0;i<6;i++){uint8_t v;if(!readReg(regs[i],v))return;Serial.printf("REG 0x%02X=0x%02X expected=0x%02X\n",regs[i],v,expected[i]);if(v!=expected[i]){Serial.println("REGISTER VERIFY FAILED");return;}}
 uint16_t value;if(!pins(value))return;
 previous=value;haveState=true;ready=true;
 Serial.printf("MCP1 READY address=0x%02X\n",address);show(value);
}
void setup(){Serial.begin(115200);delay(1500);Serial.println("MCP MODULE CROSS TEST / SDA36 SCL37 / UART115200");Serial.println("Other MCP branches are not initialized. Commands: s=status, r=rescan. LOW does not automatically mean a fault.");initialize();lastRetry=millis();}
void loop(){uint32_t now=millis();
 while(Serial.available()){char c=Serial.read();if(c=='r'||c=='R'){initialize();lastRetry=millis();}if(c=='s'||c=='S'){Serial.printf("STATUS ready=%d reads=%lu failures=%lu\n",ready,(unsigned long)reads,(unsigned long)failures);if(ready)show(previous);}}
 if(!ready&&uint32_t(now-lastRetry)>=2000){lastRetry=now;initialize();}
 if(ready&&uint32_t(now-lastRead)>=5){lastRead=now;uint16_t value;if(!pins(value)){failures++;ready=false;lastRetry=now;Serial.println("RUNTIME READ FAILED; retry in 2 seconds");}else{reads++;if(haveState&&value!=previous){uint16_t changed=value^previous;for(int i=0;i<16;i++)if(changed&(1U<<i))Serial.printf("INPUT P%c%d -> %s\n",i<8?'A':'B',i%8,(value&(1U<<i))?"HIGH":"LOW");show(value);}previous=value;haveState=true;}}
 if(uint32_t(now-lastReport)>=2000){lastReport=now;Serial.printf("ALIVE ready=%d reads=%lu failures=%lu\n",ready,(unsigned long)reads,(unsigned long)failures);}
 delay(1);
}

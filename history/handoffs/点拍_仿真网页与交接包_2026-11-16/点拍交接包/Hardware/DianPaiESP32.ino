// ESP32 Arduino core 3.x + ArduinoJson 7.x.
// One-button integration proof. Expand scanInputs() only after board/wiring is fixed.
#include <WiFi.h>
#include <NetworkUdp.h>
#include <ArduinoJson.h>
const char* WIFI_SSID="YOUR_WIFI";
const char* WIFI_PASSWORD="YOUR_PASSWORD";
IPAddress PC(192,168,1,100); // Set to the Windows PC's LAN IPv4 address.
constexpr uint16_t HOST_PORT=15160, DEVICE_PORT=15161;
constexpr int TEST_BUTTON_PIN=4; // Example only: validate against your exact ESP32 board.
NetworkUDP udp;
String session; uint32_t sequence=0,lastSend=0,lastHello=0;
String inflight;uint32_t inflightSeq=0;
bool receivedState=false,applyingState=false,grid[64]={false};
bool rawState=HIGH,stableState=HIGH;uint32_t changedAt=0;

bool sendEvent(const char* type,const char* control,int value=0,int track=0,int step=0,int delta=0){
 if(inflight.length())return false; // Stop-and-wait: no silent reordering of physical actions.
 JsonDocument d;d["v"]=1;d["session"]=session;d["seq"]=++sequence;d["type"]=type;
 d["control"]=control;d["value"]=value;d["track"]=track;d["step"]=step;d["delta"]=delta;
 inflight="";serializeJson(d,inflight);inflightSeq=sequence;lastSend=0;return true;
}
void transmit(){if(!inflight.length()||WiFi.status()!=WL_CONNECTED)return;
 if(lastSend!=0&&millis()-lastSend<250)return;
 udp.beginPacket(PC,HOST_PORT);udp.print(inflight);udp.endPacket();lastSend=millis();
}
void receive(){int size=udp.parsePacket();if(!size)return;
 if(udp.remoteIP()!=PC||udp.remotePort()!=HOST_PORT||size>2048){while(udp.available())udp.read();return;}
 char data[2049];int n=udp.read(data,2048);data[n]=0;JsonDocument d;
 if(deserializeJson(d,data)||d["v"]!=1||d["type"]!="state")return;
 if(d["ack"].as<uint32_t>()==inflightSeq){if(d["status"]=="rejected")Serial.println("Host rejected action");inflight="";}
 String cells=d["physicalCells"].as<String>();if(cells.length()!=64)return;
 applyingState=true;for(int i=0;i<64;i++)grid[i]=cells[i]=='1';
 // Mechanical self-locking version: do not drive actuators from song data.
 applyingState=false;receivedState=true;
 Serial.printf("State r%ld segment %d / %d steps\n",d["revision"].as<long>(),(d["selected"]|0)+1,d["activeSteps"]|16);
}
void onStepUserPress(int row,int column){
 if(applyingState||!receivedState||inflight.length())return;
 sendEvent("step.set","",grid[row*16+column]?0:1,row,column);
}
void scanInputs(){
 // This single momentary switch simulates step [kick,1]. Software supplies the latch.
 // A physical self-locking switch should instead send its debounced absolute state.
 bool v=digitalRead(TEST_BUTTON_PIN);if(v!=rawState){rawState=v;changedAt=millis();}
 if(millis()-changedAt>=25&&stableState!=rawState){stableState=rawState;if(stableState==LOW)onStepUserPress(3,0);}
 // Expand here: 64 matrix inputs + 18 buttons + 2 rotary encoders + 2 axial switches.
 // Button scan and actuator state feedback must be separate signal paths.
}
void setup(){Serial.begin(115200);pinMode(TEST_BUTTON_PIN,INPUT_PULLUP);
 session=String((uint32_t)ESP.getEfuseMac(),HEX)+"-"+String(esp_random(),HEX);
 WiFi.begin(WIFI_SSID,WIFI_PASSWORD);udp.begin(DEVICE_PORT);
}
void loop(){receive();scanInputs();transmit();
 if(millis()-lastHello>2000&&!inflight.length()){lastHello=millis();sendEvent("state.get","");}
 delay(1);
}


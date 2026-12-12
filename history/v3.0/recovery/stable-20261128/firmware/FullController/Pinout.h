#pragma once
#include <stdint.h>
// ESP32-S3 GPIO labels. Use built-in USB Serial/JTAG with the style encoder on GPIO41/42.
namespace FullPins {
constexpr uint8_t CHORD_SDA=10, CHORD_SCL=11;
constexpr uint8_t VOLUME=15, TEMPO=16, TONIC=17, SCALE=18, METER=8;
constexpr uint8_t TIMBRE_A=12, TIMBRE_B=13, TIMBRE_SW=14;
constexpr uint8_t STYLE_A=42, STYLE_B=41;
constexpr uint8_t ASSIGNED[]={VOLUME,TEMPO,TONIC,SCALE,METER,TIMBRE_A,TIMBRE_B,TIMBRE_SW,STYLE_A,STYLE_B,CHORD_SDA,CHORD_SCL};
constexpr bool unique(){for(unsigned i=0;i<sizeof(ASSIGNED);i++)for(unsigned j=i+1;j<sizeof(ASSIGNED);j++)if(ASSIGNED[i]==ASSIGNED[j])return false;return true;}
static_assert(unique(),"ESP pin conflict");
constexpr const char* METERS[]={"2/4","3/4","4/4","5/4","6/4","6/8","9/8","12/8"};
constexpr uint8_t TONICS[]={0,2,4,5,7,9,11};
constexpr const char* MODES[]={"大调","自然小调"};
}

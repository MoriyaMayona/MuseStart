#pragma once
#include <stdint.h>
// Board GPIO labels, not header positions. ESP32-S3 only; no external JTAG on 40/41.
namespace FullPins {
constexpr uint8_t MATRIX_SDA[2]={18,40}, MATRIX_SCL[2]={21,41};
constexpr uint8_t CHORD_SDA=8, CHORD_SCL=9;
constexpr uint8_t ASSIGNED[]={1,2,15,16,17,10,11,12,13,14,4,5,6,7,18,21,40,41,8,9};
constexpr bool unique(){for(unsigned i=0;i<sizeof(ASSIGNED);i++)for(unsigned j=i+1;j<sizeof(ASSIGNED);j++)if(ASSIGNED[i]==ASSIGNED[j])return false;return true;}
static_assert(unique(),"ESP pin conflict");
constexpr const char* METERS[]={"2/4","3/4","4/4","5/4","6/4","6/8","9/8","12/8"};
constexpr const char* MODES[]={"大调","自然小调","和声小调","多利亚","混合利底亚","利底亚","弗里几亚","洛克里亚"};
}

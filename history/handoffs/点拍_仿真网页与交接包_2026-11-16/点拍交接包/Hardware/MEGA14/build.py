"""Build with the already installed Arduino AVR toolchain; no downloads."""
from pathlib import Path
import os, subprocess
root=Path(__file__).resolve().parent
packages=Path(os.environ['LOCALAPPDATA'])/'Arduino15/packages/arduino'
core=packages/'hardware/avr/1.8.8/cores/arduino'
variant=packages/'hardware/avr/1.8.8/variants/mega'
bin=packages/'tools/avr-gcc/7.3.0-atmel3.6.1-arduino7/bin'
out=root/'build';out.mkdir(exist_ok=True)
common=['-Os','-g','-ffunction-sections','-fdata-sections','-flto','-mmcu=atmega2560','-DF_CPU=16000000L','-DARDUINO=10819','-DARDUINO_AVR_MEGA2560','-DARDUINO_ARCH_AVR','-I'+str(core),'-I'+str(variant)]
objects=[]
sources=list(core.glob('*.c'))+list(core.glob('*.cpp'))+list(core.glob('*.S'))+[root/'MEGA14.ino']
for i,src in enumerate(sources):
 obj=out/(str(i)+'.o');objects.append(str(obj))
 cpp=src.suffix in ('.cpp','.ino')
 flags=['-std=gnu++11','-fpermissive','-fno-exceptions','-fno-threadsafe-statics'] if cpp else ['-std=gnu11'] if src.suffix=='.c' else ['-x','assembler-with-cpp']
 if src.suffix=='.ino':flags+=['-x','c++']
 subprocess.run([str(bin/('avr-g++.exe' if cpp else 'avr-gcc.exe')),*common,*flags,'-c',str(src),'-o',str(obj)],check=True)
elf=out/'MEGA14.elf';hex=out/'MEGA14.hex'
subprocess.run([str(bin/'avr-gcc.exe'),'-Os','-flto','-fuse-linker-plugin','-Wl,--gc-sections','-mmcu=atmega2560','-o',str(elf),*objects,'-lm'],check=True)
subprocess.run([str(bin/'avr-objcopy.exe'),'-O','ihex','-R','.eeprom',str(elf),str(hex)],check=True)
subprocess.run([str(bin/'avr-size.exe'),str(elf)],check=True)
print(hex)

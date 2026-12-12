"""Compile the sketch translation unit against installed ESP32-S3 core/SDK, without uploading."""
from pathlib import Path
import subprocess
root=Path(__file__).parent.parent.resolve()
packages=Path.home()/'AppData/Local/Arduino15/packages/esp32'
core=packages/'hardware/esp32/3.3.12'
sdk=packages/'tools/esp32s3-libs/3.3.12'
compiler=packages/'tools/esp-x32/2601/bin/xtensa-esp32s3-elf-g++.exe'
out=root/'verification/full-controller';out.mkdir(parents=True,exist_ok=True)
args=[str(compiler),'-x','c++','-c','-Os','@'+str(sdk/'flags/cpp_flags'),'@'+str(sdk/'flags/defines'),'-iprefix',str(sdk/'include')+'/', '@'+str(sdk/'flags/includes'),'-I'+str(sdk/'qio_opi/include'),'-I'+str(core/'cores/esp32'),'-I'+str(core/'variants/esp32s3'),'-I'+str(core/'libraries/Wire/src'),'-DF_CPU=240000000L','-DARDUINO=10607','-DARDUINO_ARCH_ESP32','-DARDUINO_ESP32S3_DEV','-DARDUINO_USB_MODE=1','-DARDUINO_USB_CDC_ON_BOOT=0','-DARDUINO_USB_MSC_ON_BOOT=0','-DARDUINO_USB_DFU_ON_BOOT=0',str(root/'ESP32S3_MCP1_GPIO40_41_Diagnostic/ESP32S3_MCP1_GPIO40_41_Diagnostic.ino'),'-o',str(out/'FullController.o')]
r=subprocess.run(args,capture_output=True,text=True,encoding='utf-8',errors='replace')
(out/'compile.log').write_text(r.stdout+r.stderr,encoding='utf-8')
print(r.stdout+r.stderr)
print('PASS ESP32-S3 translation-unit compilation (not linked or uploaded)' if r.returncode==0 else 'FAIL compilation')
raise SystemExit(r.returncode)

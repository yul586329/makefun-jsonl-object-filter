import {spawnSync} from 'node:child_process';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
let pass=0,fail=0;
function run(input,argFile){
  const args=[path.join(dir,'main.ts')];
  if(argFile){const f=path.join(os.tmpdir(),'b4-'+process.pid+'-'+Math.random()+'.txt');fs.writeFileSync(f,input);args.push(f);
    const r=spawnSync(process.execPath,args);fs.unlinkSync(f);return r;}
  return spawnSync(process.execPath,args,{input});
}
function eq(name,input,expected,argFile=false){
  const r=run(input,argFile);const got=r.stdout;
  const exp=Buffer.isBuffer(expected)?expected:Buffer.from(expected);
  if(r.status===0&&got.equals(exp)){pass++;console.log('ok',name)}
  else{fail++;console.log('FAIL',name,'status',r.status,'got',JSON.stringify(got.toString()),'exp',JSON.stringify(exp.toString()),r.stderr.toString())}
}
function done(){console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)}

const inp=[
 '{"a":1}','[1,2]','"str"','123','null','true','{bad json}','','   ',
 ' {"b": [1,{"c":"你好😀"}]} ','{"d":null}','{}','{"e":1} trailing',
 '{"f":1}{"g":2}','  [ {"h":1} ]','{"i":"} brace in string"}',
 '{"j":1e999}','{"k":01}','{"l":undefined}',"'single'",'{"m":1,}',
].join('\n'); // no trailing newline: last line also judged (and dropped)
eq('mixed no trailing',inp,'{"a":1}\n {"b": [1,{"c":"你好😀"}]} \n{"d":null}\n{}\n{"i":"} brace in string"}\n{"j":1e999}\n',true);
eq('empty','','',true);
eq('only blanks','\n\n  \n','',true);
eq('object no trailing','{"x":1}','{"x":1}\n',true);
eq('crlf preserved','{"x":1}\r\n[1]\r\n{"y":2}\r\n','{"x":1}\r\n{"y":2}\r\n',true);
eq('tabs around','\t{"x":  1}\t\n','\t{"x":  1}\t\n',true);
eq('nested array top dropped','[{"x":1}]\n{"y":2}\n','{"y":2}\n',true);
done();

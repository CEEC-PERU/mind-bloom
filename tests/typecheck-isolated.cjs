'use strict';
// Type-check explicit local sources without granting filesystem access to the
// project root (which may contain environment files). Not a full tsc scan.
const fs=require('node:fs');const path=require('node:path');const ts=require('typescript');
const root=path.resolve(__dirname,'..'), files=[];
function collect(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,item.name);if(item.isDirectory())collect(full);else if(item.isFile() && /\.tsx?$/.test(item.name))files.push(full);}}
collect(path.join(root,'src'));collect(path.join(root,'tests'));
files.push(path.join(root,'App.tsx'),path.join(root,'index.d.ts'));
const config=ts.readConfigFile(path.join(root,'tsconfig.json'),ts.sys.readFile);
if(config.error){console.error(ts.flattenDiagnosticMessageText(config.error.messageText,'\n'));process.exit(1);}
const parsed=ts.parseJsonConfigFileContent({...config.config,files,include:[]},ts.sys,root);
const program=ts.createProgram({rootNames:parsed.fileNames,options:{...parsed.options,noEmit:true}});
const diagnostics=[...parsed.errors,...ts.getPreEmitDiagnostics(program)];
if(diagnostics.length){for(const d of diagnostics)console.error(ts.flattenDiagnosticMessageText(d.messageText,'\n'));process.exitCode=1;}
else console.log(`Isolated TypeScript: ${files.length} explicit source files checked`);

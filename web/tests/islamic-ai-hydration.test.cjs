const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const React=require('react');
const {renderToString}=require('react-dom/server');
const source=fs.readFileSync(path.join(__dirname,'../app/components/IslamicAIWorkspace.tsx'),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function render(browser){
 let reads=0,writes=0;
 const localStorage={getItem(key){reads++;return key==='deen_islamic_ai_credits_v2'?'2':key==='deen_islamic_ai_last_date'?new Date().toDateString():JSON.stringify([{id:'saved',title:'Saved chat from yesterday',msgs:[],date:'Yesterday'}]);},setItem(){writes++;}};
 const context={exports:{},require:(name)=>name.endsWith(".css")?{}:require(name),console,...(browser?{window:{},localStorage}:{})};
 vm.runInNewContext(code,context);
 const html=renderToString(React.createElement(context.exports.IslamicAIWorkspace,{language:'en'}));
 return{html,reads,writes};
}
test('saved credits and chat history do not change the first browser render',()=>{
 const server=render(false),client=render(true);
 assert.equal(client.html,server.html);
 assert.equal(client.reads,0,'localStorage must not be read during render');
 assert.equal(client.writes,0,'render must not reset stored credits');
 assert.doesNotMatch(client.html,/Saved chat from yesterday/);
 assert.doesNotMatch(client.html,/setShowHistory\(false\)/,'implementation code must not appear as page text');
});


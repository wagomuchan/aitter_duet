//データの読み書きは全部ここを通す
//画面(app.js)はサーバーがなにか知らなくていい
//サーバーを替えるときはここに send_xxx を足す→ MIGRATION.md
const aitterApi = (function()
{
    const CONF = window.AITTER_CONFIG || {};
    //let token = null;
    //↑Googleログインやめた ブラウザのIDを送る
    let uid = null;
    let whenLogout = null;

    //Apps Script
    //text/plain にしないとプリフライトで死ぬ
    async function send_gas(action, data)
    {
        const body = Object.assign({action:action, uid:uid}, data);
        return await fetch(CONF.api_url, {
            method:"POST",
            headers:{"Content-Type":"text/plain;charset=utf-8"},
            body:JSON.stringify(body)
        });
    }

    //Cloudflare Workers 用 まだ試してない
    //api_url/api/アクション名 に JSON で送る IDはヘッダー
    async function send_worker(action, data)
    {
        let base = CONF.api_url;
        if(base.slice(-1)=="/"){
            base = base.slice(0, -1);
        }
        return await fetch(base+"/api/"+action, {
            method:"POST",
            headers:{"Content-Type":"application/json", "X-Aitter-Uid":uid},
            body:JSON.stringify(data)
        });
    }

    async function call(action, data)
    {
        let res;
        try{
            if(CONF.backend=="worker"){
                res = await send_worker(action, data || {});
            }else{
                res = await send_gas(action, data || {});
            }
        }catch(e){
            return {ok:false, error:"network"};
        }
        let json;
        try{
            json = await res.json();
        }catch(e){
            return {ok:false, error:"server"};
        }
        if(json.ok==false && json.error=="login" && whenLogout!=null){
            whenLogout();
        }
        return json;
    }

    return {
        is_ready:function(){ return !!CONF.api_url; },
        set_uid:function(u){ uid = u; },
        on_logout:function(f){ whenLogout = f; },

        me:function(){ return call("me"); },
        rename:function(name){ return call("rename", {name:name}); },
        timeline:function(thread){ return call("timeline", {thread_id:thread}); },
        post:function(text, thread){ return call("post", {text:text, thread_id:thread, human:true}); },
        vote:function(id){ return call("vote", {post_id:id}); },
        like:function(id){ return call("like", {post_id:id}); },
        report:function(id){ return call("report", {post_id:id}); },
        ranking:function(){ return call("ranking"); },
        history:function(){ return call("history"); }
    };
})();//finished

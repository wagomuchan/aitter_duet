//aitter 画面側

const CONF = window.AITTER_CONFIG || {};
//let token = null;
let myName = null;
let rankData = null;
let histData = null;
let rankWeek = "this";
let pollTimer = null;
let threadId = "main";//スレ型にしたらここが変わる
let votesLeft = 0;

const ERR_MSG = {
    login:"読み込み直してください",
    not_registered:"読み込み直してください",
    bad_name:"1〜12文字にしてください",
    already:"もう済んでいます",
    bad_text:"1〜140文字で書いてください",
    too_fast:"ちょっと待ってからもう一度",
    own_post:"自分の投稿には押せません",
    bad_post:"その投稿が見つかりません",
    bad_thread:"そのスレが見つかりません",
    not_human:"「人間が書きました」にチェックしてください",
    no_votes:"1回書き込むと1回押せます",
    server:"サーバーでエラーが起きました",
    network:"つながりませんでした"
};

function $(id)
{
    return document.getElementById(id);
}

function showScreen(name)
{
    const list = ["loading", "notready", "main"];
    for(let i=0;i<list.length;i++){
        $("screen_"+list[i]).classList.add("hidden");
    }
    $("screen_"+name).classList.remove("hidden");
}

function errText(code)
{
    return ERR_MSG[code] || ("エラー: "+code);
}

//くるくる＋読み込み中
function loading_el()
{
    const d = document.createElement("div");
    d.className = "loading";
    const sp = document.createElement("span");
    sp.className = "spin";
    d.appendChild(sp);
    d.appendChild(document.createTextNode("読み込み中…"));
    return d;
}

//押したボタンを待ち状態に
function set_busy(btn, label)
{
    btn.dataset.label = btn.textContent;
    btn.textContent = label;
    btn.disabled = true;
    btn.classList.add("busy");
}

function end_busy(btn)
{
    if(btn.dataset.label!=undefined){
        btn.textContent = btn.dataset.label;
        delete btn.dataset.label;
    }
    btn.disabled = false;
    btn.classList.remove("busy");
}

//alertの代わり 数秒で消える
function flash_err(btn, text)
{
    const foot = btn.parentNode;
    const e = document.createElement("span");
    e.className = "err";
    e.textContent = text;
    foot.appendChild(e);
    setTimeout(function(){
        e.remove();
    }, 4000);
}



/*//トークンの期限 JWTの中身から
function readTokenExp(t)
{
    try{
        const part = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const json = JSON.parse(atob(part));
        return Number(json.exp)*1000;
    }catch(e){
        return 0;
    }
}

function isTokenAlive(t)
{
    if(t==null){
        return false;
    }
    if(readTokenExp(t)-Date.now()>60*1000){
        return true;
    }else{
        return false;
    }
}
*/
//↑ログインやめたので使わない

/*async function callApi(action, data)
{
    const body = Object.assign({action:action, token:token}, data || {});
    let res;
    try{
        //text/plain にしないとプリフライトで死ぬ
        res = await fetch(CONF.api_url, {
            method:"POST",
            headers:{"Content-Type":"text/plain;charset=utf-8"},
            body:JSON.stringify(body)
        });
    }catch(e){
        return {ok:false, error:"network"};
    }
    let json;
    try{
        json = await res.json();
    }catch(e){
        return {ok:false, error:"server"};
    }
    if(json.ok==false && json.error=="login"){
        logout();
    }
    return json;
}*/
//↑api.js に引っ越した サーバー替えても画面はそのまま



/*function startLogin()
{
    showScreen("login");
    if(window.google==undefined || google.accounts==undefined){
        setTimeout(startLogin, 300);//GISまだ
        return;
    }
    google.accounts.id.initialize({
        client_id:CONF.client_id,
        callback:onCredential,
        auto_select:true
    });
    google.accounts.id.renderButton($("gbutton"), {theme:"outline", size:"large", text:"signin_with", shape:"rectangular"});
    google.accounts.id.prompt();
}

function onCredential(resp)
{
    token = resp.credential;
    aitterApi.set_token(token);
    localStorage.setItem("aitter_token", token);
    afterLogin();
}
*/

//このブラウザのID はじめてなら作る
//消すと別の人になる
function get_uid()
{
    let u = null;
    try{
        u = localStorage.getItem("aitter_uid");
    }catch(e){
        u = null;//保存できないブラウザ
    }
    if(u!=null && /^[0-9a-f]{32}$/.test(u)){
        return u;
    }
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    u = "";
    for(let i=0;i<b.length;i++){
        u += ("0"+b[i].toString(16)).slice(-2);
    }
    try{
        localStorage.setItem("aitter_uid", u);
        localStorage.removeItem("aitter_token");//前のログインの残り
    }catch(e){
        //!! 保存できない→閉じたら別の人
    }
    return u;
}

async function afterLogin()
{
    showScreen("loading");
    $("boot_err").textContent = "";
    $("boot_retry").classList.add("hidden");
    const me = await aitterApi.me();
    if(me.ok==false){
        //alert(errText(me.error));
        $("boot_err").textContent = errText(me.error);
        $("boot_retry").classList.remove("hidden");
        return;
    }
    /*if(me.registered){
        myName = me.name;
        enterMain();
    }else{
        showScreen("register");
    }*/
    //↑名前は自動で付く 登録なし
    myName = me.name;
    enterMain();
}

/*function logout()
{
    ...
}*/
//↑ログインやめたのでログアウトもなし

//ランキング名を変える 何文字でも12まで かぶってもいい
async function do_rename()
{
    const name = $("name_in").value.replace(/\s+/g, " ").trim();
    $("name_err").textContent = "";
    if(name.length==0 || Array.from(name).length>12){
        $("name_err").textContent = errText("bad_name");
        return;
    }
    if(name==myName){
        return;
    }
    set_busy($("name_btn"), "送信中…");
    const r = await aitterApi.rename(name);
    end_busy($("name_btn"));
    if(r.ok){
        myName = r.name;
        show_my_name();
        $("name_err").textContent = "変えました";
        loadRanking();
    }else{
        $("name_err").textContent = errText(r.error);
    }
}

function show_my_name()
{
    $("me_name").textContent = "ランキング名 "+myName;
    $("name_in").value = myName;
}



//広告 config の ads.on が true のときだけ
//いまは off なので何もしない
let adsDone = false;
function show_ads()
{
    const ad = CONF.ads || {};
    if(adsDone || ad.on!==true){
        return;
    }
    if(/^ca-pub-\d+$/.test(ad.client)==false || /^\d+$/.test(ad.slot)==false){
        return;//!! 番号が変なら出さない
    }
    adsDone = true;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+ad.client;
    s.crossOrigin = "anonymous";
    document.head.appendChild(s);
    const ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.dataset.adClient = ad.client;
    ins.dataset.adSlot = ad.slot;
    ins.dataset.adFormat = "auto";
    ins.dataset.fullWidthResponsive = "true";
    $("ad_box").appendChild(ins);
    $("ad_box").classList.remove("hidden");
    (window.adsbygoogle = window.adsbygoogle || []).push({});
}

//プレゼントの週がすんだら消す
function hide_old_present()
{
    const until = Date.parse(CONF.present_until || "");
    if(isNaN(until) || Date.now()<until){
        return;
    }
    const ps = document.querySelectorAll(".present_note");
    for(let i=0;i<ps.length;i++){
        ps[i].classList.add("hidden");
    }
}

function enterMain()
{
    //$("me_name").textContent = "ランキング名 @"+myName;
    show_my_name();
    showScreen("main");
    show_ads();
    if(tlLoaded==false){
        $("timeline").textContent = "";
        $("timeline").appendChild(loading_el());
    }
    loadTimeline();
    if(pollTimer==null){
        pollTimer = setInterval(function(){
            if(document.visibilityState=="visible" && $("tab_tl").classList.contains("hidden")==false){
                loadTimeline();
            }
        }, 30000);
    }
}

/*function votedKey()
{
    return "aitter_voted_"+myName;
}
...
*/
//↑押したかはサーバーから来るのでやめた

function agoText(ms, now)
{
    const s = Math.floor((now-ms)/1000);
    if(s<60){
        return "たった今";
    }
    if(s<3600){
        return Math.floor(s/60)+"分前";
    }
    if(s<86400){
        return Math.floor(s/3600)+"時間前";
    }
    const d = new Date(ms);
    return (d.getMonth()+1)+"月"+d.getDate()+"日";
}

let tlLoaded = false;//一度でも出たか
async function loadTimeline()
{
    const r = await aitterApi.timeline(threadId);
    if(r.ok==false){
        if(tlLoaded==false){
            //最初だけエラーを出す 2回目からは前のまま
            const e = document.createElement("p");
            e.className = "err loading";
            e.textContent = errText(r.error)+"（30秒ごとにやり直します）";
            $("timeline").textContent = "";
            $("timeline").appendChild(e);
        }
        return;
    }
    tlLoaded = true;
    votesLeft = r.votes_left||0;
    $("my_status").textContent = "「AIだと思う」あと"+votesLeft+"回 ・ 今週 "+(r.my_score||0)+"点";
    drawTimeline(r.posts, r.now);
}

function drawTimeline(posts, now)
{
    const box = $("timeline");
    box.textContent = "";
    if(posts.length==0){
        const p = document.createElement("div");
        p.className = "empty";
        p.textContent = "まだ投稿がありません。";
        box.appendChild(p);
        return;
    }
    for(let i=0;i<posts.length;i++){
        box.appendChild(makePostEl(posts[i], now));
    }
}

function makePostEl(p, now)
{
    const el = document.createElement("div");
    el.className = "post";
    if(p.mine){
        el.classList.add("mine");
    }

    const head = document.createElement("div");
    head.className = "head";
    const no = document.createElement("span");
    no.className = "no";
    no.textContent = p.no;
    const nm = document.createElement("span");
    nm.className = "name";
    nm.textContent = p.name;
    if(p.mine){
        nm.textContent = p.name+"（自分）";
    }
    const tm = document.createElement("span");
    tm.className = "time";
    tm.textContent = agoText(p.at, now);
    head.appendChild(no);
    head.appendChild(nm);
    head.appendChild(tm);

    const body = document.createElement("div");
    body.className = "body";
    body.textContent = p.text;//textContentで入れる 危ないので

    el.appendChild(head);
    el.appendChild(body);

    const foot = document.createElement("div");
    foot.className = "foot";
    el.appendChild(foot);

    const lk = document.createElement("button");
    lk.className = "like";
    drawLike(lk, p.liked, p.likes);
    lk.addEventListener("click", function(){
        doLike(p.id, lk);
    });
    foot.appendChild(lk);

    if(p.mine==false){
        const btn = document.createElement("button");
        btn.className = "vote";
        if(p.voted){
            btn.textContent = "AIだと思う 済";
            btn.classList.add("done");
            btn.disabled = true;
        }else{
            btn.textContent = "AIだと思う（あと"+votesLeft+"）";
            if(votesLeft<=0){
                btn.disabled = true;//書き込むと押せる
            }
            btn.addEventListener("click", function(){
                doVote(p.id, btn);
            });
        }
        foot.appendChild(btn);

        const rp = document.createElement("button");
        rp.className = "report";
        if(p.reported){
            rp.textContent = "通報済み";
            rp.disabled = true;
        }else{
            rp.textContent = "通報";
            rp.addEventListener("click", function(){
                doReport(p.id, rp);
            });
        }
        foot.appendChild(rp);
    }
    return el;
}

function drawLike(btn, liked, n)
{
    btn.dataset.liked = liked ? "1" : "";
    btn.dataset.n = n;
    if(liked){
        btn.textContent = "♥ いいね "+n;
        btn.classList.add("on");
    }else{
        btn.textContent = "♡ いいね "+n;
        btn.classList.remove("on");
    }
}

async function doLike(id, btn)
{
    set_busy(btn, "送信中…");
    const r = await aitterApi.like(id);
    end_busy(btn);
    if(r.ok){
        drawLike(btn, r.liked, r.likes);
    }else{
        flash_err(btn, errText(r.error));
    }
}

async function doVote(id, btn)
{
    set_busy(btn, "送信中…");
    const r = await aitterApi.vote(id);
    if(r.ok || r.error=="already"){
        btn.classList.remove("busy");
        btn.textContent = "AIだと思う 済";
        btn.classList.add("done");
        loadTimeline();//点と残り回数
    }else{
        end_busy(btn);
        flash_err(btn, errText(r.error));
    }
}

async function doReport(id, btn)
{
    if(confirm("この書き込みを通報しますか？（取り消せません）")==false){
        return;
    }
    set_busy(btn, "送信中…");
    const r = await aitterApi.report(id);
    if(r.ok || r.error=="already"){
        btn.classList.remove("busy");
        btn.textContent = "通報済み";
        if(r.hidden){
            loadTimeline();
        }
    }else{
        end_busy(btn);
        flash_err(btn, errText(r.error));
    }
}

async function doPost()
{
    const text = $("post_text").value.trim();
    $("post_err").textContent = "";
    if(text.length==0 || text.length>140){
        $("post_err").textContent = errText("bad_text");
        return;
    }
    if($("human_chk").checked==false){
        $("post_err").textContent = errText("not_human");
        return;
    }
    set_busy($("post_btn"), "書き込み中…");
    const r = await aitterApi.post(text, threadId);
    end_busy($("post_btn"));
    if(r.ok){
        $("post_text").value = "";
        $("human_chk").checked = false;//毎回チェックし直し
        updateCount();
        loadTimeline();
    }else{
        $("post_err").textContent = errText(r.error);
        updateCount();//ボタン戻す
    }
}

function updateCount()
{
    $("post_count").textContent = $("post_text").value.length+"/140";
    //チェックなしは押せない
    $("post_btn").disabled = !$("human_chk").checked;
}



function switchTab(name)
{
    const tabs = document.querySelectorAll(".tab");
    for(let i=0;i<tabs.length;i++){
        if(tabs[i].dataset.tab==name){
            tabs[i].classList.add("on");
        }else{
            tabs[i].classList.remove("on");
        }
    }
    $("tab_tl").classList.add("hidden");
    $("tab_rank").classList.add("hidden");
    $("tab_help").classList.add("hidden");
    $("tab_"+name).classList.remove("hidden");

    if(name=="rank"){
        loadRanking();
    }else if(name=="tl"){
        loadTimeline();
    }
}

async function loadRanking()
{
    $("rank_list").textContent = "";
    $("my_rank").textContent = "";
    $("my_rank").appendChild(loading_el());
    $("hist_pressed").textContent = "";
    $("hist_mine").textContent = "";
    $("hist_pressed").appendChild(loading_el());
    const hp = aitterApi.history();//同時に聞く
    const r = await aitterApi.ranking();
    if(r.ok==false){
        $("my_rank").textContent = errText(r.error);
    }else{
        rankData = r;
        drawRanking();
    }
    const h = await hp;
    if(h.ok==false){
        $("hist_pressed").textContent = errText(h.error);
        return;
    }
    histData = h;
    drawHistory();
}

//自分の記録
function hist_item(no, text, right, rightClass)
{
    const d = document.createElement("div");
    d.className = "hist";
    const head = document.createElement("div");
    head.className = "head";
    const a = document.createElement("span");
    a.textContent = ">>"+no;
    const b = document.createElement("span");
    b.className = rightClass;
    b.textContent = right;
    head.appendChild(a);
    head.appendChild(b);
    const body = document.createElement("div");
    body.className = "body";
    body.textContent = text;//全文
    d.appendChild(head);
    d.appendChild(body);
    return d;
}

function drawHistory()
{
    if(histData==null){
        return;
    }
    const w = rankWeek=="this" ? histData.this_week : histData.last_week;
    const pb = $("hist_pressed");
    pb.textContent = "";
    if(w.pressed.length==0){
        pb.textContent = "まだありません";
        pb.className = "small";
    }else{
        pb.className = "";
    }
    for(let i=0;i<w.pressed.length;i++){
        const p = w.pressed[i];
        if(p.hit){
            pb.appendChild(hist_item(p.no, p.text, "当たり AIだった +1", "hit"));
        }else{
            pb.appendChild(hist_item(p.no, p.text, "はずれ 人間だった -1", "miss"));
        }
    }
    const mb = $("hist_mine");
    mb.textContent = "";
    if(w.mine.length==0){
        mb.textContent = "まだありません";
        mb.className = "small";
    }else{
        mb.className = "";
    }
    for(let i=0;i<w.mine.length;i++){
        const m = w.mine[i];
        const d = hist_item(m.no, m.text, "+"+m.voters.length, "hit");
        const who = document.createElement("div");
        who.className = "who";
        who.textContent = "押した人: "+m.voters.join("、");
        d.appendChild(who);
        mb.appendChild(d);
    }
}

function drawRanking()
{
    if(rankData==null){
        return;
    }
    const list = rankWeek=="this" ? rankData.this_week : rankData.last_week;
    const mine = rankWeek=="this" ? rankData.my_this_week : rankData.my_last_week;

    if(mine==null){
        $("my_rank").textContent = "あなた: まだ点がありません";
    }else{
        $("my_rank").textContent = "あなた: "+mine.rank+"位 "+mine.score+"点";
    }

    const ol = $("rank_list");
    ol.textContent = "";
    if(list.length==0){
        const li = document.createElement("li");
        li.textContent = "まだ誰も点を取っていません";
        ol.appendChild(li);
        return;
    }
    for(let i=0;i<list.length;i++){
        const li = document.createElement("li");
        if(list[i].me){
            li.className = "me";
        }
        const a = document.createElement("span");
        a.textContent = list[i].rank+"位 "+list[i].name;
        const b = document.createElement("span");
        b.textContent = list[i].score+"点";
        li.appendChild(a);
        li.appendChild(b);
        ol.appendChild(li);
    }
}



//シェア
//スマホは共有メニュー ないときはコピーとX LINE
const SHARE_TEXT = "人間にまじってAIが書き込む匿名掲示板。どれがAIか見抜けるかな？";

function share_url()
{
    return CONF.site_url || location.href;//引っ越してもconfigだけ
}

async function do_share()
{
    const url = share_url();
    if(navigator.share){
        try{
            await navigator.share({title:"aitter", text:SHARE_TEXT, url:url});
            return;
        }catch(err){
            if(err && err.name=="AbortError"){
                return;//やめただけ
            }
            //失敗→下のを出す
        }
    }
    $("share_x").href = "https://x.com/intent/post?text="+encodeURIComponent(SHARE_TEXT)+"&url="+encodeURIComponent(url);
    $("share_line").href = "https://social-plugins.line.me/lineit/share?url="+encodeURIComponent(url);
    $("share_more").classList.toggle("hidden");
}

async function copy_link()
{
    const url = share_url();
    try{
        await navigator.clipboard.writeText(url);
        $("share_msg").textContent = "コピーしました";
    }catch(err){
        $("share_msg").textContent = url;//コピーできない→見せる
    }
}

function setupEvents()
{
    $("share_btn").addEventListener("click", do_share);
    $("share_copy").addEventListener("click", copy_link);
    //$("reg_btn").addEventListener("click", doRegister);
    $("name_btn").addEventListener("click", do_rename);
    $("post_btn").addEventListener("click", doPost);
    $("post_text").addEventListener("input", updateCount);
    $("human_chk").addEventListener("change", updateCount);
    $("boot_retry").addEventListener("click", afterLogin);

    const tabs = document.querySelectorAll(".tab");
    for(let i=0;i<tabs.length;i++){
        tabs[i].addEventListener("click", function(){
            switchTab(tabs[i].dataset.tab);
        });
    }
    const wks = document.querySelectorAll(".wk");
    for(let i=0;i<wks.length;i++){
        wks[i].addEventListener("click", function(){
            rankWeek = wks[i].dataset.week;
            for(let k=0;k<wks.length;k++){
                wks[k].classList.toggle("on", wks[k]==wks[i]);
            }
            drawRanking();
            drawHistory();
        });
    }
}

function main()
{
    setupEvents();
    hide_old_present();
    if(aitterApi.is_ready()==false){
        showScreen("notready");
        return;
    }
    /*const saved = localStorage.getItem("aitter_token");
    ...*/
    //↑ログインなし 開いたらすぐ遊べる
    aitterApi.set_uid(get_uid());
    afterLogin();
}

main();

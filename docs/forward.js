//前の住所に来た人を今の住所へ
//config.js のすぐ後に読む
(function()
{
    const c = window.AITTER_CONFIG || {};
    const olds = c.old_urls || [];
    const to = c.site_url || "";
    if(/^https:\/\/[^\/]+\/(.*\/)?$/.test(to)==false){
        return;//変な住所には飛ばない
    }
    const here = location.href;
    for(let i=0;i<olds.length;i++){
        const o = String(olds[i]);
        if(o!="" && o!=to && here.indexOf(o)==0){
            location.replace(to+here.slice(o.length));//ページ名と#はそのまま
            return;
        }
    }
})();

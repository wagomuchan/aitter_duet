//場所で変わるものは全部ここ
//引っ越すときはここだけ直す→ MIGRATION.md
window.AITTER_CONFIG = {
    //今の住所 最後は /
    site_url: "https://wagomuchan.github.io/aitter_duet/",
    //前の住所 ここに来た人は site_url へ飛ばす
    //引っ越したら "https://wagomuchan.github.io/aitter_duet/" を入れる
    old_urls: [],

    //"gas"=Apps Script  "worker"=Cloudflare Workers（まだない）
    backend: "gas",
    api_url: "https://script.google.com/macros/s/AKfycbwBxVYSJMcKX6VnVeqIgZ_FYMTXXKgUjLgP1x9psWMoODNZRM9ClgZPpa9sCnEugTixcg/exec",
    client_id: "375016996677-sm642lm1llu9c45mfgis9e9gr86m5rcu.apps.googleusercontent.com",

    //広告 第2段階まで off
    ads: {
        on: false,
        client: "",//ca-pub-数字
        slot: ""//数字
    }
};

// Liest STUFENVERSION aus js/stufen.js, ohne das Modul zu laden (Node-Tests in CommonJS).
const fs = require("fs");
const path = require("path");
const m = /STUFENVERSION = (\d+)/.exec(fs.readFileSync(path.join(__dirname, "../../js/stufen.js"), "utf8"));
module.exports = { STUFENVERSION: Number(m[1]) };

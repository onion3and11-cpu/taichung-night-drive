# 工具

遊戲本身不需要這些工具就能執行。只有要改地形、拍畫面或重做模型時才用。

## 改地形：`tools/land/`

改過 `dist/data/geo.mjs`（海岸、城鎮、道路、鐵路）、`routes.mjs` 或 `sights.mjs` 之後要重算：

```
node tools/roads/heights.mjs
node tools/land/export.mjs
python3 tools/land/raster.py
node tools/gen_depots.mjs
```

`heights.mjs` 算高架道路的高度，`gen_depots.mjs` 重新找機場、港口和車站可以停車停船的位置。只想換停放的車種，改 `gen_depots.mjs` 後單獨跑最後一行就好。

V9.3 新增跑道和停機坪後還沒有重算地形。第一次重跑時，高雄、花蓮、臺東、澎湖、桃園機場附近的地面會被整平，最多差約 3.3 公尺。

需要 Python 的 `numpy` 和 `opencv-python`。結果寫進 `dist/art/landData.mjs`。`export.mjs` 會列出每個景點離道路、鐵路多遠；出現 `CLASH` 表示壓到街道。

## 拍畫面：`tools/preview/`

```
npm install --no-save playwright && npx playwright install chromium
node tools/preview/shots.mjs taipei '[{"n":"a","x":7160,"z":-6700,"yaw":0,"time":15}]' 1 1280x720
```

`x`、`z` 是遊戲座標（x 往東、z 往南），`time` 是幾點，`1` 是畫質 0 到 2。沒有顯示卡的電腦一張約要半分鐘。

## 重做模型：`blender/`

模型用 Python 寫在 `blender/*.py`，由 Blender 執行 `run.py` 產生 `.npz`，再用 `pack.py` 打包：

```
python3 blender/pack.py blender/raw/street blender/raw/people
python3 blender/pack.py blender/raw/island --island
```

`blender/raw/` 是 Blender 產生的原始檔，只放在交接 ZIP 裡。用上面兩行重打包，結果和遊戲裡的檔案完全相同。
`run.py` 會在「文件/TaichungBlender」資料夾讀寫檔案，要先把 `blender/*.py` 和 `blender/people/` 複製過去，再執行 `blender -b --factory-startup --python run.py -- rail`。最後一個字是要做的組別，名稱列在 `run.py` 的 `SETS` 和 `NEW`。

## 其他

- `tools/roads/counties.mjs`：替 22 縣市的特色活動找空地，寫進 `dist/data/spots.mjs`。
- `tools/solid/scan.mjs`：找出看得到卻走得過去的東西。
- `tools/solid/footprints.mjs`：從模型算出碰撞外框，結果存成 `tools/solid/foot.json` 供對照。遊戲用的 `dist/data/footprints.mjs` 不會自動改，要自己把需要的部分併進去。

後兩個和拍畫面一樣需要 Playwright。

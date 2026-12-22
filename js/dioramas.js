/* ==========================================================================
   Dorvim Sandbox — Handcrafted Playable Dioramas
   Includes Hydroelectric Dam, Chemistry Lab, Living Terrarium & Nuclear Plant
   ========================================================================== */

window.DorvimDioramas = (function () {
  const E = window.DorvimElements;
  const ID = E.ID;

  const LIST = [
    { id: 'backyard',  i18n: 'diorama_backyard',  colors: ['#69a85d', '#3496d8', '#d8b578'] },
    { id: 'blank',     i18n: 'diorama_blank',     colors: ['#161518', '#222026', '#161518'] },
    { id: 'hydro',     i18n: 'diorama_hydro',     colors: ['#3496d8', '#84a87c', '#9a9e9a'] },
    { id: 'chemlab',   i18n: 'diorama_chemlab',   colors: ['#94e244', '#f4f6f8', '#5ec8e8'] },
    { id: 'terrarium', i18n: 'diorama_terrarium', colors: ['#52b4de', '#64a858', '#f2c83c'] },
    { id: 'nuclear',   i18n: 'diorama_nuclear',   colors: ['#3ea8f5', '#82d896', '#9a9e9a'] },
    { id: 'island',    i18n: 'diorama_island',    colors: ['#74b2cc', '#69a85d', '#d8b578'] },
    { id: 'campfire',  i18n: 'diorama_campfire',  colors: ['#141d34', '#5ee8b6', '#f29c44'] },
    { id: 'aquarium',  i18n: 'diorama_aquarium',  colors: ['#4a9ec6', '#ec747a', '#e8a258'] },
    { id: 'volcano',   i18n: 'diorama_volcano',   colors: ['#797673', '#eb6424', '#d8e3eb'] },
    { id: 'kitchen',   i18n: 'diorama_kitchen',   colors: ['#b25e48', '#d09e5c', '#e6d3b2'] },
    { id: 'storm',     i18n: 'diorama_storm',     colors: ['#565f70', '#d07e50', '#4f9ec6'] },
    { id: 'workshop',  i18n: 'diorama_workshop',  colors: ['#54b0f2', '#e0864e', '#e2c052'] },
    { id: 'blast',     i18n: 'diorama_blast',     colors: ['#cc483e', '#949692', '#4a9ec8'] }
  ];

  function fillRect(eng, x0, y0, x1, y1, elemId, onlyEmpty) {
    const minX = Math.max(0, Math.floor(Math.min(x0, x1)));
    const maxX = Math.min(eng.getWidth() - 1, Math.floor(Math.max(x0, x1)));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1)));
    const maxY = Math.min(eng.getHeight() - 1, Math.floor(Math.max(y0, y1)));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (onlyEmpty && eng.getCellId(x, y) !== 0) continue;
        if (elemId === 0) eng.clearCell(x, y);
        else eng.setCell(x, y, elemId);
      }
    }
  }

  function fillCircle(eng, cx, cy, r, elemId, prob, onlyEmpty) {
    const r2 = r * r;
    const p = prob == null ? 1 : prob;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const x = Math.floor(cx + dx);
        const y = Math.floor(cy + dy);
        if (!eng.inBounds(x, y)) continue;
        if (onlyEmpty && eng.getCellId(x, y) !== 0) continue;
        if (p < 1 && Math.random() > p) continue;
        if (elemId === 0) eng.clearCell(x, y);
        else eng.setCell(x, y, elemId);
      }
    }
  }

  function drawTree(eng, baseX, baseY, trunkH) {
    let tx = baseX;
    for (let k = 0; k < trunkH; k++) {
      const y = baseY - k;
      eng.setCell(tx, y, ID.wood);
      if (k < 3) eng.setCell(tx + 1, y, ID.wood);
      if (k > 3 && Math.random() < 0.25) tx += Math.random() < 0.5 ? -1 : 1;
    }
    const topY = baseY - trunkH;
    fillCircle(eng, tx, topY - 1, 5, ID.leaf, 0.88, true);
    fillCircle(eng, tx - 4, topY + 1, 3, ID.leaf, 0.85, true);
    fillCircle(eng, tx + 4, topY + 1, 3, ID.leaf, 0.85, true);
    if (eng.inBounds(tx - 2, topY + 4)) eng.setCell(tx - 2, topY + 4, ID.berry);
    if (eng.inBounds(tx + 3, topY + 3)) eng.setCell(tx + 3, topY + 3, ID.berry);
  }

  function drawPine(eng, baseX, baseY, height) {
    for (let k = 0; k < height; k++) {
      eng.setCell(baseX, baseY - k, ID.wood);
    }
    for (let tier = 0; tier < 4; tier++) {
      const ty = baseY - Math.floor(height * 0.4) - tier * 4;
      const half = 5 - tier;
      for (let dy = 0; dy <= 2; dy++) {
        const span = Math.max(0, half - dy);
        fillRect(eng, baseX - span, ty - dy, baseX + span, ty - dy, ID.leaf, true);
      }
    }
    eng.setCell(baseX, baseY - height - 2, ID.leaf);
  }

  function drawCloud(eng, cx, cy, rx, ry, elemId) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d <= 1.0 && Math.random() < (1.15 - d * 0.55)) {
          eng.setCell(Math.floor(cx + dx), Math.floor(cy + dy), elemId);
        }
      }
    }
  }

  // =========================================================================
  // 1. NUCLEAR POWER PLANT (Usina Nuclear) — Fully operational closed cycle!
  //    Containment Dome + Cherenkov Core + Control Rods (grabbable!)
  //    + Steam Duct + Spinning Steam Turbines + Lit Control Room + Cooling Tower
  // =========================================================================
  function buildNuclearPlant(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const floorY = Math.floor(h * 0.84);

    // 1. Bedrock, Concrete Plant Slab & Perimeter Grass
    fillRect(eng, 0, floorY, w - 1, h - 1, ID.granite, false);
    fillRect(eng, 0, floorY, w - 1, floorY + 2, ID.dirt, false);
    fillRect(eng, 0, floorY - 1, Math.floor(w * 0.08), floorY - 1, ID.grass, false);
    fillRect(eng, Math.floor(w * 0.92), floorY - 1, w - 1, floorY - 1, ID.grass, false);
    // Heavy reinforced concrete plant foundation
    fillRect(eng, Math.floor(w * 0.07), floorY - 1, Math.floor(w * 0.93), floorY + 4, ID.concrete, false);

    // 2. REACTOR CONTAINMENT DOME (Left-Center)
    const domeL = Math.floor(w * 0.10);
    const domeR = Math.floor(w * 0.40);
    const domeCx = Math.floor((domeL + domeR) * 0.5);
    const domeRx = Math.floor((domeR - domeL) * 0.5);
    const domeWallTop = Math.floor(h * 0.44);
    const domeRy = Math.max(12, Math.floor(domeRx * 0.62));

    // Thick concrete outer containment walls + lead radiation liner
    fillRect(eng, domeL, domeWallTop, domeL + 2, floorY - 1, ID.concrete, false);
    fillRect(eng, domeL + 3, domeWallTop + 2, domeL + 3, floorY - 2, ID.lead, false);
    fillRect(eng, domeR - 2, domeWallTop, domeR, floorY - 1, ID.concrete, false);
    fillRect(eng, domeR - 3, domeWallTop + 2, domeR - 3, floorY - 2, ID.lead, false);
    // Lead shield floor beneath reactor
    fillRect(eng, domeL + 3, floorY - 2, domeR - 3, floorY - 2, ID.lead, false);

    // Arched concrete containment dome roof
    for (let dy = -domeRy; dy <= 0; dy++) {
      for (let dx = -domeRx; dx <= domeRx; dx++) {
        const d = Math.sqrt((dx * dx) / (domeRx * domeRx) + (dy * dy) / (domeRy * domeRy));
        if (d <= 1.0 && d >= 0.78) {
          const px = domeCx + dx;
          const py = domeWallTop + dy;
          if (eng.inBounds(px, py)) {
            eng.setCell(px, py, d < 0.85 ? ID.lead : ID.concrete);
          }
        }
      }
    }

    // Armored observation window on the left dome wall
    fillRect(eng, domeL, Math.floor(h * 0.56), domeL + 3, Math.floor(h * 0.64), ID.reinforced_glass, false);

    // Reactor Pressure Vessel Pool (Steel walls holding water/heavy water)
    const coreL = domeL + 6;
    const coreR = domeR - 6;
    const coreBot = floorY - 3;
    const coreTop = Math.floor(h * 0.54);
    fillRect(eng, coreL, coreTop, coreL + 1, coreBot, ID.steel, false);
    fillRect(eng, coreR - 1, coreTop, coreR, coreBot, ID.steel, false);
    fillRect(eng, coreL, coreBot, coreR, coreBot, ID.steel, false);

    // Fill Reactor Vessel with Water + Heavy Water coolant
    fillRect(eng, coreL + 2, coreTop + 2, coreR - 2, coreBot - 1, ID.water, false);
    fillRect(eng, coreL + 2, coreBot - 10, coreR - 2, coreBot - 1, ID.heavy_water, false);
    // Auto-leveling coolant feedwater valve (only replenishes water that boiled into steam!)
    eng.setCell(coreL + 2, coreTop + 1, ID.spout);

    // Alternating Fuel Rods, Graphite Moderators & Grabbable Control Rods (symmetrically centered!)
    const rodMargin = 8;
    const rodStartX = coreL + rodMargin;
    const rodEndX = coreR - rodMargin - 1;
    const rodBot = coreBot - 3;
    const rodTop = coreTop + 5;
    const numFuel = 4;
    for (let k = 0; k < numFuel; k++) {
      const fx = Math.round(rodStartX + ((rodEndX - rodStartX) / (numFuel - 1)) * k);
      // 2px wide Nuclear Fuel Rod
      fillRect(eng, fx, rodTop + 2, fx + 1, rodBot, ID.fuel_rod, false);
      // Control Rod & Graphite Moderator cleanly centered between adjacent fuel rods
      if (k < numFuel - 1) {
        const nextFx = Math.round(rodStartX + ((rodEndX - rodStartX) / (numFuel - 1)) * (k + 1));
        const mx = Math.round((fx + 1 + nextFx) * 0.5);
        // Control Rod (grab & lift with Agarrar tool to increase reactor output!)
        fillRect(eng, mx, coreTop - 5, mx, rodBot - 4, ID.control_rod, false);
        fillRect(eng, mx - 1, coreTop - 6, mx + 1, coreTop - 5, ID.steel, false);
        // Graphite moderator block near core base
        fillRect(eng, mx, rodBot - 2, mx, rodBot, ID.graphite, false);
      }
    }

    // Starter steam & neutrons so reactor is immediately alive!
    for (let k = 0; k < 24; k++) {
      const sx = coreL + 4 + Math.floor(Math.random() * Math.max(2, coreR - coreL - 8));
      const sy = domeWallTop - 6 + Math.floor(Math.random() * Math.max(2, coreTop - domeWallTop + 5));
      if (eng.inBounds(sx, sy) && eng.getCellId(sx, sy) === 0) eng.setCell(sx, sy, ID.steam);
    }
    for (let k = 0; k < 8; k++) {
      const nx = rodStartX + Math.floor(Math.random() * Math.max(2, rodEndX - rodStartX));
      const ny = rodTop + 3 + Math.floor(Math.random() * Math.max(2, rodBot - rodTop - 4));
      if (eng.getCellId(nx, ny) === ID.water || eng.getCellId(nx, ny) === ID.heavy_water) {
        eng.setCell(nx, ny, ID.neutron);
      }
    }

    // Thermal/Radiation Safety Sensor + Warning Beacon on top of the Dome!
    const domeTopY = Math.max(4, domeWallTop - domeRy);
    eng.setCell(domeCx, domeTopY + 3, ID.sensor);
    fillRect(eng, domeCx, domeTopY - 3, domeCx, domeTopY + 2, ID.wire, false);
    fillRect(eng, domeCx - 1, domeTopY - 4, domeCx + 1, domeTopY - 3, ID.led, false);

    // 3. STEAM DUCT & TURBINE HALL (Center)
    const turbL = domeR + 1;
    const turbR = Math.floor(w * 0.68);
    const ductTop = domeWallTop - 3;
    const ductBot = domeWallTop + 6;

    // Carve steam exit opening through upper-right dome wall into steam duct
    fillRect(eng, domeR - 3, ductTop + 2, domeR + 1, ductBot - 1, 0, false);
    // Steel steam pipe walls connecting dome to Turbine Hall
    fillRect(eng, domeR - 2, ductTop, turbR, ductTop + 1, ID.steel, false);
    fillRect(eng, domeR, ductBot, turbR - 4, ductBot + 1, ID.steel, false);

    // Steam circulation fan at dome exit pushing steam smoothly across turbines into cooling tower!
    fillRect(eng, domeR - 1, ductTop + 3, domeR - 1, ductBot - 2, ID.fan, false);

    // Steam Turbines right inside the steam duct!
    const turbX1 = Math.floor(w * 0.47);
    const turbX2 = Math.floor(w * 0.55);
    const turbX3 = Math.floor(w * 0.62);
    const turbMidY = Math.floor((ductTop + ductBot) * 0.5);
    [turbX1, turbX2, turbX3].forEach(tx => {
      fillRect(eng, tx - 1, turbMidY - 1, tx + 1, turbMidY + 1, ID.steam_turbine, false);
      // Pre-seed steam right inside duct around turbines so grid lights up immediately!
      for (let sx = tx - 3; sx <= tx + 3; sx++) {
        if (eng.getCellId(sx, turbMidY) === 0) eng.setCell(sx, turbMidY, ID.steam);
        if (eng.getCellId(sx, turbMidY - 2) === 0) eng.setCell(sx, turbMidY - 2, ID.steam);
      }
    });

    // Copper Power Bus wired directly into all 3 Turbines AND down into the Control Room!
    fillRect(eng, turbX1, ductTop - 3, turbX3 + 4, ductTop - 3, ID.copper, false);
    fillRect(eng, turbX1, ductTop - 2, turbX1, turbMidY - 1, ID.wire, false);
    fillRect(eng, turbX2, ductTop - 2, turbX2, turbMidY - 1, ID.wire, false);
    fillRect(eng, turbX3, ductTop - 2, turbX3, turbMidY - 1, ID.wire, false);

    // Control Room Building right below the Turbine Duct
    const ctrlL = turbL + 2;
    const ctrlR = turbR - 2;
    const ctrlTop = Math.floor(h * 0.62);
    fillRect(eng, ctrlL, ctrlTop, ctrlR, floorY - 2, ID.concrete, false);
    fillRect(eng, ctrlL + 2, ctrlTop + 2, ctrlR - 2, floorY - 2, 0, false);
    // Wide glass control room windows
    fillRect(eng, ctrlL + 6, ctrlTop + 5, ctrlR - 6, ctrlTop + 10, ID.glass, false);
    // Continuous conductive drop cable from middle turbine straight through duct floor to Control Room lamps!
    fillRect(eng, turbX2, turbMidY + 1, turbX2, ctrlTop + 2, ID.wire, false);
    fillRect(eng, ctrlL + 4, ctrlTop + 2, ctrlR - 4, ctrlTop + 2, ID.wire, false);
    for (let lx = ctrlL + 6; lx <= ctrlR - 6; lx += 7) {
      fillRect(eng, lx, ctrlTop + 3, lx + 1, ctrlTop + 3, ID.lamp, false);
    }
    // Exterior Copper-Roofed Substation Lamp Post on the left grass
    const poleX = Math.floor(w * 0.05);
    fillRect(eng, poleX, floorY - 14, poleX, floorY - 2, ID.steel, false);
    fillRect(eng, poleX - 2, floorY - 15, poleX + 2, floorY - 15, ID.copper, false);
    eng.setCell(poleX, floorY - 14, ID.lamp);
    eng.setCell(poleX + 1, floorY - 14, ID.battery);

    // Control Room Engineers!
    eng.setCell(ctrlL + 8, floorY - 3, ID.human);
    eng.setCell(ctrlR - 9, floorY - 3, ID.human);

    // 4. HYPERBOLIC COOLING TOWER (Right side!)
    const towCx = Math.floor(w * 0.81);
    const towTop = Math.floor(h * 0.24);
    const towBot = floorY - 2;
    const towH = towBot - towTop;
    const baseHalf = Math.max(14, Math.floor(w * 0.095));

    for (let y = towTop; y <= towBot; y++) {
      const u = (y - towTop) / Math.max(1, towH);
      const waist = u - 0.28;
      const halfW = Math.round(baseHalf * (0.58 + waist * waist * 0.82));
      const lx = towCx - halfW;
      const rx = towCx + halfW;
      const inDuct = y >= ductTop + 2 && y <= ductBot - 1;
      if (!inDuct) {
        fillRect(eng, lx, y, lx + 1, y, ID.concrete, false);
      }
      fillRect(eng, rx - 1, y, rx, y, ID.concrete, false);
    }
    // Bridge steam duct cleanly into cooling tower
    fillRect(eng, turbR - 4, ductTop, towCx - Math.round(baseHalf * 0.68), ductTop + 1, ID.steel, false);
    fillRect(eng, turbR - 4, ductBot, towCx - Math.round(baseHalf * 0.68), ductBot + 1, ID.steel, false);

    // Condenser Bank inside lower Cooling Tower + Cool Water Basin (with overflow drain)
    const condY = Math.floor(h * 0.71);
    fillRect(eng, towCx - 9, condY, towCx - 5, condY + 1, ID.condenser, false);
    fillRect(eng, towCx + 5, condY, towCx + 9, condY + 1, ID.condenser, false);
    fillRect(eng, towCx - baseHalf + 3, towBot - 5, towCx + baseHalf - 3, towBot, ID.water, false);
    eng.setCell(towCx + baseHalf - 2, towBot - 6, ID.void);

    // Photogenic billowing white steam plumes rising out the top of the Hyperbolic Cooling Tower!
    for (let k = 0; k < 44; k++) {
      const px = towCx + Math.floor((Math.random() - 0.5) * baseHalf * 1.15);
      const py = towTop - 2 - Math.floor(Math.random() * 18);
      if (eng.inBounds(px, py)) eng.setCell(px, py, ID.steam);
    }
    for (let k = 0; k < 22; k++) {
      const px = towCx + Math.floor((Math.random() - 0.5) * baseHalf * 0.85);
      const py = towTop + 4 + Math.floor(Math.random() * 20);
      if (eng.inBounds(px, py) && eng.getCellId(px, py) === 0) eng.setCell(px, py, ID.steam);
    }

    // Soft clouds & a tree outside the plant perimeter
    drawTree(eng, Math.floor(w * 0.95), floorY - 2, 10);
    drawCloud(eng, w * 0.22, h * 0.12, 12, 3, ID.cloud);
    drawCloud(eng, w * 0.62, h * 0.11, 14, 4, ID.cloud);
  }

  // =========================================================================
  // 2. Living Island (Ilha Viva)
  // =========================================================================
  function buildIsland(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const waterY = Math.floor(h * 0.72);

    for (let x = 0; x < w; x++) {
      const nx = (x / w) * 2 - 1;
      const hill = Math.exp(-nx * nx * 4.8) * (h * 0.24) + Math.sin(x * 0.09) * 2.2;
      const surfaceY = Math.floor(h * 0.83 - hill);

      for (let y = surfaceY; y < h; y++) {
        if (y > h - 8) eng.setCell(x, y, ID.granite);
        else if (Math.abs(nx) > 0.36 && y < surfaceY + 6) eng.setCell(x, y, ID.sand);
        else if (y < surfaceY + 2 && surfaceY < waterY - 1) eng.setCell(x, y, ID.grass);
        else eng.setCell(x, y, ID.dirt);
      }

      if (surfaceY > waterY) {
        for (let y = waterY; y < surfaceY; y++) eng.setCell(x, y, ID.water);
      }

      if (surfaceY < waterY - 3 && Math.random() < 0.08 && Math.abs(nx) < 0.32) {
        eng.setCell(x, surfaceY - 1, ID.flower);
      }
    }

    const cx = Math.floor(w * 0.5);
    const hillTop = Math.floor(h * 0.59);
    drawTree(eng, cx - Math.floor(w * 0.1), hillTop + 4, 11);
    drawTree(eng, cx + Math.floor(w * 0.08), hillTop + 3, 13);
    // Bamboo shoot on island slope!
    eng.setCell(cx + Math.floor(w * 0.14), hillTop + 6, ID.bamboo);

    // Swimming fish, kelp, turtles & bobbing ducks
    for (let k = 0; k < 5; k++) {
      const fx = Math.floor(w * (0.06 + k * 0.04));
      const fy = waterY + 4 + (k % 3) * 3;
      if (eng.getCellId(fx, fy) === ID.water) eng.setCell(fx, fy, ID.fish);
      const rx = w - fx;
      if (eng.getCellId(rx, fy) === ID.water) eng.setCell(rx, fy, ID.fish);
    }
    eng.setCell(Math.floor(w * 0.14), waterY - 1, ID.duck);
    eng.setCell(Math.floor(w * 0.85), waterY - 1, ID.duck);
    eng.setCell(Math.floor(w * 0.09), waterY + 5, ID.turtle);

    // Beach crabs & hopping frog
    eng.setCell(Math.floor(w * 0.28), waterY - 2, ID.crab);
    eng.setCell(Math.floor(w * 0.72), waterY - 2, ID.crab);
    eng.setCell(cx - 18, hillTop + 6, ID.frog);

    // Songbirds, butterflies, people, bees & fireflies
    eng.setCell(Math.floor(w * 0.35), Math.floor(h * 0.28), ID.bird);
    eng.setCell(Math.floor(w * 0.62), Math.floor(h * 0.24), ID.bird);
    eng.setCell(cx - 6, hillTop - 6, ID.butterfly);
    eng.setCell(cx + 12, hillTop - 8, ID.butterfly);

    eng.setCell(cx - 2, hillTop - 2, ID.human);
    eng.setCell(cx + 5, hillTop - 1, ID.human);
    for (let k = 0; k < 4; k++) eng.setCell(cx - 15 + k * 10, hillTop - 12 - (k % 2) * 5, ID.bee);
    for (let k = 0; k < 5; k++) eng.setCell(cx - 24 + k * 12, hillTop - 18 + (k % 3) * 4, ID.firefly);

    drawCloud(eng, w * 0.24, h * 0.16, 13, 4, ID.cloud);
    drawCloud(eng, w * 0.72, h * 0.2, 16, 5, ID.cloud);
  }

  // =========================================================================
  // 3. Starry Camp (Acampamento) — cozy fireside + aurora borealis!
  // =========================================================================
  function buildCampfire(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const groundY = Math.floor(h * 0.80);

    for (let x = 0; x < w; x++) {
      const ySurf = Math.floor(groundY + Math.sin(x * 0.045) * 3.5);
      for (let y = ySurf; y < h; y++) {
        if (y > h - 7) eng.setCell(x, y, ID.rock);
        else if (y < ySurf + 2) eng.setCell(x, y, ID.grass);
        else eng.setCell(x, y, ID.dirt);
      }
      if (Math.random() < 0.05) eng.setCell(x, ySurf - 1, Math.random() < 0.35 ? ID.mushroom : ID.flower);
    }

    drawPine(eng, Math.floor(w * 0.12), groundY, 16);
    drawPine(eng, Math.floor(w * 0.21), groundY + 1, 20);
    drawPine(eng, Math.floor(w * 0.78), groundY + 1, 19);
    drawPine(eng, Math.floor(w * 0.88), groundY, 15);

    // Shimmering Aurora ribbons in the northern starry sky!
    for (let x = Math.floor(w * 0.22); x < Math.floor(w * 0.78); x += 2) {
      const ay = Math.floor(h * 0.14 + Math.sin(x * 0.05) * 5);
      for (let dy = 0; dy < 5; dy++) {
        if (Math.random() < 0.65) eng.setCell(x, ay + dy, ID.aurora);
      }
    }

    // Cozy cloth tent on the left
    const tentX = Math.floor(w * 0.34);
    for (let ty = 0; ty < 11; ty++) {
      const half = 11 - ty;
      eng.setCell(tentX - half, groundY - ty, ID.cloth);
      eng.setCell(tentX - half + 1, groundY - ty, ID.cloth);
      eng.setCell(tentX + half, groundY - ty, ID.cloth);
      eng.setCell(tentX + half - 1, groundY - ty, ID.cloth);
    }
    eng.setCell(tentX, groundY - 7, ID.battery);
    eng.setCell(tentX, groundY - 6, ID.lamp);

    // Stone-ringed campfire with roasting marshmallows
    const fireX = Math.floor(w * 0.54);
    fillRect(eng, fireX - 5, groundY - 2, fireX - 4, groundY, ID.rock, false);
    fillRect(eng, fireX + 4, groundY - 2, fireX + 5, groundY, ID.rock, false);
    fillRect(eng, fireX - 3, groundY - 1, fireX + 3, groundY, ID.charcoal, false);
    fillRect(eng, fireX - 2, groundY - 2, fireX + 2, groundY - 2, ID.torch, false);
    fillRect(eng, fireX - 3, groundY - 5, fireX - 2, groundY - 4, ID.marshmallow, false);
    fillRect(eng, fireX + 2, groundY - 5, fireX + 3, groundY - 4, ID.marshmallow, false);

    eng.setCell(fireX - 9, groundY - 2, ID.human);
    eng.setCell(fireX + 9, groundY - 2, ID.human);
    for (let k = 0; k < 14; k++) {
      eng.setCell(
        Math.floor(w * (0.14 + Math.random() * 0.72)),
        Math.floor(h * (0.36 + Math.random() * 0.36)),
        ID.firefly
      );
    }
    eng.setCell(Math.floor(w * 0.68), groundY - 2, ID.frog);
  }

  // =========================================================================
  // 4. Cozy Aquarium (Aquário) — with growing coral reef, kelp & turtles!
  // =========================================================================
  function buildAquarium(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const left = Math.floor(w * 0.16);
    const right = Math.floor(w * 0.84);
    const top = Math.floor(h * 0.24);
    const bot = Math.floor(h * 0.86);
    const waterTop = top + 9;

    fillRect(eng, left - 4, bot + 1, right + 4, bot + 6, ID.wood, false);
    fillRect(eng, left, top, left + 1, bot, ID.reinforced_glass, false);
    fillRect(eng, right - 1, top, right, bot, ID.reinforced_glass, false);
    fillRect(eng, left, bot - 1, right, bot, ID.reinforced_glass, false);

    for (let x = left + 2; x < right - 1; x++) {
      const sandH = 6 + Math.floor(Math.sin(x * 0.12) * 2.5);
      fillRect(eng, x, bot - 1 - sandH, x, bot - 2, ID.sand, false);
      fillRect(eng, x, waterTop, x, bot - 2 - sandH, ID.salt_water, false);
    }

    // Vibrant coral reefs, crystals & kelp fronds
    const c1 = Math.floor(w * 0.30);
    const c2 = Math.floor(w * 0.68);
    fillCircle(eng, c1, bot - 8, 4, ID.rock, 0.9, false);
    eng.setCell(c1, bot - 12, ID.coral);
    eng.setCell(c1 + 2, bot - 11, ID.coral);
    eng.setCell(c1 - 2, bot - 11, ID.crystal);
    fillCircle(eng, c2, bot - 9, 5, ID.rock, 0.9, false);
    eng.setCell(c2 - 1, bot - 14, ID.coral);
    eng.setCell(c2 + 2, bot - 13, ID.coral);

    for (let k = 0; k < 6; k++) {
      const ax = left + 10 + Math.floor(((right - left - 20) / 5) * k);
      fillRect(eng, ax, bot - 17, ax, bot - 9, k % 2 === 0 ? ID.kelp : ID.algae, false);
    }

    for (let k = 0; k < 12; k++) {
      const fx = left + 8 + Math.floor(Math.random() * (right - left - 16));
      const fy = waterTop + 5 + Math.floor(Math.random() * (bot - waterTop - 20));
      eng.setCell(fx, fy, ID.fish);
    }
    eng.setCell(Math.floor(w * 0.50), waterTop + 14, ID.turtle);
    eng.setCell(Math.floor(w * 0.45), bot - 9, ID.crab);
    eng.setCell(Math.floor(w * 0.56), bot - 9, ID.crab);
    eng.setCell(Math.floor(w * 0.38), waterTop - 1, ID.duck);
    eng.setCell(Math.floor(w * 0.60), waterTop - 1, ID.duck);

    eng.setCell(Math.floor(w * 0.50), top - 4, ID.spout);
    fillRect(eng, left + 8, top - 8, right - 8, top - 8, ID.wire, false);
    eng.setCell(left + 8, top - 7, ID.battery);
    eng.setCell(Math.floor(w * 0.32), top - 7, ID.lamp);
    eng.setCell(Math.floor(w * 0.68), top - 7, ID.lamp);
  }

  // =========================================================================
  // 5. Volcano (Vulcão)
  // =========================================================================
  function buildVolcano(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const peakX = Math.floor(w * 0.44);
    const peakY = Math.floor(h * 0.34);
    const baseY = Math.floor(h * 0.86);

    for (let x = 0; x < w; x++) {
      const dist = Math.abs(x - peakX);
      const slope = Math.max(0, 1 - dist / (w * 0.34));
      const mountainY = Math.floor(baseY - Math.pow(slope, 1.15) * (baseY - peakY));
      const craterW = 6;

      for (let y = mountainY; y < h; y++) {
        if (dist <= craterW && y < h - 10) continue;
        if (y < mountainY + 2 && x < peakX - 10 && mountainY < h * 0.62) eng.setCell(x, y, ID.snow);
        else if (y < mountainY + 2 && x > peakX + w * 0.25) eng.setCell(x, y, ID.grass);
        else if (y < mountainY + 6 && x > peakX + w * 0.25) eng.setCell(x, y, ID.dirt);
        else eng.setCell(x, y, y > h - 8 ? ID.obsidian : ID.granite);
      }
    }

    fillCircle(eng, peakX, h - 14, 13, ID.lava, 1, false);
    fillRect(eng, peakX - 4, peakY + 4, peakX + 4, h - 12, ID.lava, false);
    fillRect(eng, peakX - 3, h - 8, peakX + 3, h - 6, ID.heater, false);

    drawCloud(eng, peakX, peakY - 12, 16, 4, ID.ash_cloud);
    for (let k = 0; k < 16; k++) {
      eng.setCell(peakX - 4 + Math.floor(Math.random() * 9), peakY - 2 - Math.floor(Math.random() * 14), ID.smoke);
    }

    const vilX = Math.floor(w * 0.78);
    fillRect(eng, vilX - 14, baseY - 2, vilX - 4, baseY + 4, ID.water, false);
    fillRect(eng, vilX + 2, baseY - 9, vilX + 12, baseY - 1, ID.wood, false);
    fillRect(eng, vilX + 4, baseY - 7, vilX + 10, baseY - 1, 0, false);
    fillRect(eng, vilX + 6, baseY - 6, vilX + 8, baseY - 4, ID.glass, false);
    for (let ry = 0; ry < 5; ry++) {
      fillRect(eng, vilX + 1 + ry, baseY - 10 - ry, vilX + 13 - ry, baseY - 10 - ry, ID.brick, false);
    }
    eng.setCell(vilX - 1, baseY - 2, ID.human);
    drawTree(eng, vilX + 18, baseY - 1, 10);
  }

  // =========================================================================
  // 6. Cozy Kitchen (Cozinha)
  // =========================================================================
  function buildKitchen(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const floorY = Math.floor(h * 0.84);

    fillRect(eng, 0, floorY, w - 1, h - 1, ID.brick, false);

    const stoveL = Math.floor(w * 0.08);
    const stoveR = Math.floor(w * 0.42);
    const panY = floorY - 12;

    fillRect(eng, stoveL, panY, stoveL + 3, floorY - 1, ID.brick, false);
    fillRect(eng, stoveR - 3, panY, stoveR, floorY - 1, ID.brick, false);
    fillRect(eng, stoveL + 4, panY + 1, stoveR - 4, panY + 1, ID.heater, false);
    fillRect(eng, stoveL + 4, floorY - 4, stoveR - 4, floorY - 1, ID.charcoal, false);
    fillRect(eng, stoveL + 6, floorY - 5, stoveR - 6, floorY - 5, ID.ember, false);
    fillRect(eng, stoveL - 1, panY - 1, stoveR + 1, panY, ID.iron, false);
    fillRect(eng, stoveL - 1, panY - 6, stoveL, panY - 1, ID.iron, false);
    fillRect(eng, stoveR, panY - 6, stoveR + 1, panY - 1, ID.iron, false);

    fillRect(eng, stoveL + 4, panY - 4, stoveL + 11, panY - 2, ID.dough, false);
    fillRect(eng, stoveL + 15, panY - 3, stoveL + 21, panY - 2, ID.egg, false);
    fillRect(eng, stoveR - 12, panY - 3, stoveR - 4, panY - 2, ID.popcorn_kernel, false);

    const shelfL = Math.floor(w * 0.50);
    const shelfR = Math.floor(w * 0.92);
    const shelf1Y = Math.floor(h * 0.42);
    const shelf2Y = Math.floor(h * 0.66);

    fillRect(eng, shelfL, shelf1Y, shelfR, shelf1Y + 2, ID.wood, false);
    fillRect(eng, shelfL, shelf2Y, shelfR, shelf2Y + 2, ID.wood, false);

    const jarItemsTop = [ID.flour, ID.soda, ID.milk, ID.coffee_powder];
    const jarItemsBot = [ID.tomato, ID.marshmallow, ID.chocolate, ID.cheese];

    function buildJar(jx, jy, itemId) {
      const jw = 9, jh = 11;
      fillRect(eng, jx, jy - jh, jx, jy - 1, ID.glass, false);
      fillRect(eng, jx + jw, jy - jh, jx + jw, jy - 1, ID.glass, false);
      fillRect(eng, jx, jy - 1, jx + jw, jy - 1, ID.glass, false);
      fillRect(eng, jx + 1, jy - jh + 3, jx + jw - 1, jy - 2, itemId, false);
    }

    const span = shelfR - shelfL - 12;
    for (let k = 0; k < 4; k++) {
      const jx = shelfL + 2 + Math.floor((span / 3) * k);
      buildJar(jx, shelf1Y, jarItemsTop[k]);
      buildJar(jx, shelf2Y, jarItemsBot[k]);
    }

    eng.setCell(Math.floor(w * 0.46), floorY - 1, ID.human);
  }

  // =========================================================================
  // 7. Stormy Coast (Tempestade) — Copper roof oxidizes in real storm rain!
  // =========================================================================
  function buildStorm(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const seaY = Math.floor(h * 0.74);

    for (let x = 0; x < w; x++) {
      let topY;
      if (x < w * 0.45) topY = Math.floor(h * 0.64 + Math.sin(x * 0.08) * 2);
      else if (x < w * 0.56) topY = Math.floor(h * 0.64 + ((x - w * 0.45) / (w * 0.11)) * (h * 0.24));
      else topY = Math.floor(h * 0.88);
      for (let y = topY; y < h; y++) {
        eng.setCell(x, y, y < topY + 2 && x < w * 0.45 ? ID.grass : ID.rock);
      }
      if (topY > seaY) {
        for (let y = seaY; y < topY; y++) eng.setCell(x, y, ID.salt_water);
      }
    }

    const hx = Math.floor(w * 0.24);
    const hy = Math.floor(h * 0.64);
    fillRect(eng, hx - 10, hy - 16, hx + 10, hy - 1, ID.brick, false);
    fillRect(eng, hx - 8, hy - 14, hx + 8, hy - 1, 0, false);
    fillRect(eng, hx - 10, hy - 10, hx - 10, hy - 6, ID.glass, false);
    fillRect(eng, hx + 10, hy - 10, hx + 10, hy - 6, ID.glass, false);
    // Gleaming copper roof that oxidizes into patina in the rain!
    for (let ry = 0; ry < 7; ry++) {
      fillRect(eng, hx - 11 + ry, hy - 17 - ry, hx + 11 - ry, hy - 17 - ry, ID.copper, false);
    }
    fillRect(eng, hx, hy - 32, hx, hy - 16, ID.copper, false);
    fillRect(eng, hx, hy - 15, hx, hy - 11, ID.wire, false);
    fillRect(eng, hx - 5, hy - 11, hx + 5, hy - 11, ID.wire, false);
    fillRect(eng, hx - 5, hy - 10, hx - 4, hy - 9, ID.lamp, false);
    fillRect(eng, hx + 4, hy - 10, hx + 5, hy - 9, ID.lamp, false);
    eng.setCell(hx, hy - 12, ID.battery);
    eng.setCell(hx - 2, hy - 2, ID.human);

    for (let k = 0; k < 4; k++) {
      eng.setCell(Math.floor(w * (0.64 + k * 0.08)), seaY + 6 + (k % 2) * 3, ID.fish);
    }

    drawCloud(eng, w * 0.22, h * 0.14, 18, 5, ID.storm_cloud);
    drawCloud(eng, w * 0.50, h * 0.12, 22, 6, ID.storm_cloud);
    drawCloud(eng, w * 0.78, h * 0.16, 18, 5, ID.rain_cloud);
    eng.addWind(w * 0.5, h * 0.25, 2.2, 0.1, 35, false);
  }

  // =========================================================================
  // 8. Fireworks & Toys Lab (Oficina & Fogos)
  // =========================================================================
  function buildWorkshop(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const floorY = Math.floor(h * 0.86);

    fillRect(eng, 0, floorY, w - 1, h - 1, ID.wall, false);

    const lx = Math.floor(w * 0.18);
    const clonerY = Math.floor(h * 0.28);
    eng.setCell(lx, clonerY, ID.cloner);
    eng.setCellMeta(lx, clonerY, ID.gold);
    eng.setCell(lx + 1, clonerY, ID.cloner);
    eng.setCellMeta(lx + 1, clonerY, ID.glitter);

    fillRect(eng, lx - 4, floorY - 3, lx + 6, floorY - 2, ID.spring, false);
    fillRect(eng, lx + 12, floorY - 12, lx + 13, floorY - 4, ID.portal_blue, false);

    const cx = Math.floor(w * 0.50);
    fillRect(eng, cx - 3, Math.floor(h * 0.25), cx + 3, Math.floor(h * 0.26), ID.portal_orange, false);

    const bowlY = floorY - 2;
    fillRect(eng, cx - 10, bowlY - 14, cx - 10, bowlY, ID.glass, false);
    fillRect(eng, cx + 10, bowlY - 14, cx + 10, bowlY, ID.glass, false);
    fillRect(eng, cx - 10, bowlY, cx + 10, bowlY, ID.glass, false);

    const fx = Math.floor(w * 0.66);
    const fy = Math.floor(h * 0.62);
    fillRect(eng, fx, fy - 3, fx + 1, fy + 2, ID.fan, false);
    eng.setCell(fx - 1, fy, ID.battery);
    fillRect(eng, fx + 5, fy + 2, fx + 11, fy + 3, ID.glass, false);
    fillRect(eng, fx + 5, fy - 1, fx + 5, fy + 2, ID.glass, false);
    fillRect(eng, fx + 11, fy - 1, fx + 11, fy + 2, ID.glass, false);
    fillRect(eng, fx + 6, fy, fx + 10, fy + 1, ID.soap, false);

    const rx = Math.floor(w * 0.84);
    fillRect(eng, rx - 4, floorY - 4, rx + 4, floorY - 1, ID.brick, false);
    eng.setCell(rx, floorY - 5, ID.firework);
    eng.setCell(rx - 2, floorY - 5, ID.firework);
    eng.setCell(rx + 2, floorY - 5, ID.firework);
    eng.setCell(cx - 18, floorY - 10, ID.balloon);
    eng.setCell(cx + 18, floorY - 10, ID.balloon);

    fillRect(eng, rx - 8, Math.floor(h * 0.42), rx + 6, Math.floor(h * 0.42), ID.wire, false);
    eng.setCell(rx - 8, Math.floor(h * 0.42) + 1, ID.battery);
    eng.setCell(rx - 4, Math.floor(h * 0.42) + 1, ID.lamp);
    eng.setCell(rx, Math.floor(h * 0.42) + 1, ID.lamp);
    eng.setCell(rx + 4, Math.floor(h * 0.42) + 1, ID.lamp);
  }

  // =========================================================================
  // 9. Blast & Shockwave Range (Campo de Explosões) — Test shockwaves & cover!
  // =========================================================================
  function buildBlastRange(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const floorY = Math.floor(h * 0.82);

    // Desert ground + bedrock
    fillRect(eng, 0, floorY, w - 1, h - 1, ID.granite, false);
    fillRect(eng, 0, floorY - 4, w - 1, floorY, ID.sand, false);

    // Left: Reinforced Concrete Bunker with Armored Glass window & observer
    const bx = Math.floor(w * 0.14);
    fillRect(eng, bx - 10, floorY - 18, bx + 10, floorY - 4, ID.concrete, false);
    fillRect(eng, bx - 7, floorY - 15, bx + 7, floorY - 4, 0, false);
    fillRect(eng, bx + 8, floorY - 14, bx + 10, floorY - 9, ID.reinforced_glass, false);
    // Fragile glass lamp behind bunker stays shielded by blast shadow!
    fillRect(eng, bx - 16, floorY - 14, bx - 15, floorY - 5, ID.glass, false);
    eng.setCell(bx, floorY - 5, ID.human);

    // Center: Explosive Test Pad (TNT + Fuse + C4)
    const tx = Math.floor(w * 0.44);
    fillRect(eng, tx - 6, floorY - 5, tx + 6, floorY - 4, ID.steel, false);
    fillRect(eng, tx - 3, floorY - 10, tx + 3, floorY - 6, ID.tnt, false);
    fillRect(eng, tx - 3, floorY - 11, tx - 3, floorY - 13, ID.fuse, false);

    // Right-Center: Deep Water Basin (dramatic shockwave splash & tidal wave!)
    const poolL = Math.floor(w * 0.54);
    const poolR = Math.floor(w * 0.72);
    fillRect(eng, poolL - 1, floorY - 4, poolR + 1, floorY + 7, ID.concrete, false);
    fillRect(eng, poolL, floorY - 4, poolR, floorY + 5, ID.water, false);

    // Far Right: Multi-story Brick & Glass Target Tower (shatters dynamically!)
    const twx = Math.floor(w * 0.82);
    for (let floor = 0; floor < 3; floor++) {
      const fy = floorY - 5 - floor * 11;
      fillRect(eng, twx - 7, fy - 10, twx - 6, fy, ID.brick, false);
      fillRect(eng, twx + 6, fy - 10, twx + 7, fy, ID.brick, false);
      fillRect(eng, twx - 5, fy - 8, twx - 5, fy - 2, ID.glass, false);
      fillRect(eng, twx + 5, fy - 8, twx + 5, fy - 2, ID.glass, false);
      fillRect(eng, twx - 7, fy - 10, twx + 7, fy - 9, ID.wood, false);
    }
    // Copper dish on roof
    fillRect(eng, twx - 4, floorY - 38, twx + 4, floorY - 37, ID.copper, false);
  }

  // =========================================================================
  // 10. HYDROELECTRIC DAM & U-TUBE (Usina Hidrelétrica)
  //     Showcases hydrostatic pressure jets, spinning water wheels powering
  //     a village, floating corks/ducks, and a live U-Tube communicating vessel!
  // =========================================================================
  function buildHydroDam(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const floorY = Math.floor(h * 0.85);
    const damX = Math.floor(w * 0.34);
    const damTop = Math.floor(h * 0.28);

    // Mountain bedrock & river channel floor
    fillRect(eng, 0, floorY, w - 1, h - 1, ID.granite, false);
    fillRect(eng, 0, damTop + 4, 3, floorY, ID.rock, false);
    // Concrete Dam Wall (tapered thick base -> narrower top!)
    for (let y = damTop; y <= floorY; y++) {
      const u = (y - damTop) / Math.max(1, floorY - damTop);
      const thick = Math.round(3 + u * 6);
      fillRect(eng, damX, y, damX + thick, y, ID.concrete, false);
    }

    // Carve pressurized lower spillway jet opening!
    const jetY = Math.floor(h * 0.67);
    fillRect(eng, damX, jetY, damX + 10, jetY + 2, 0, false);

    // Fill Deep Reservoir on the left with high-pressure water + continuous mountain spring!
    fillRect(eng, 4, damTop + 5, damX - 1, floorY - 1, ID.water, false);
    fillRect(eng, 5, damTop - 4, 9, damTop - 4, ID.spout, false);
    // Floating ducks, corks & ice chunks bobbing on reservoir waves!
    eng.setCell(Math.floor(w * 0.14), damTop + 3, ID.duck);
    eng.setCell(Math.floor(w * 0.24), damTop + 3, ID.duck);
    fillRect(eng, Math.floor(w * 0.18), damTop + 3, Math.floor(w * 0.20), damTop + 4, ID.cork, false);
    fillRect(eng, Math.floor(w * 0.08), damTop + 3, Math.floor(w * 0.10), damTop + 4, ID.ice_chunk, false);

    // Spinning Hydroelectric Water Wheels right in the parabolic spillway stream!
    const ww1X = damX + 18;
    const ww1Y = Math.floor(h * 0.72);
    const ww2X = damX + 30;
    const ww2Y = Math.floor(h * 0.77);
    fillRect(eng, ww1X - 2, ww1Y - 2, ww1X + 2, ww1Y + 2, ID.water_wheel, false);
    fillRect(eng, ww2X - 2, ww2Y - 2, ww2X + 2, ww2Y + 2, ID.water_wheel, false);

    // River catch basin + overflow drain so downstream stays lively & never floods!
    fillRect(eng, damX + 8, floorY - 2, Math.floor(w * 0.66), floorY - 1, ID.sand, false);
    fillRect(eng, Math.floor(w * 0.63), floorY - 4, Math.floor(w * 0.63), floorY - 2, ID.void, false);

    // Overhead Power Lines from Water Wheels to Cozy Riverside Cabin!
    const houseL = Math.floor(w * 0.50);
    const houseR = Math.floor(w * 0.62);
    const houseTop = Math.floor(h * 0.52);
    // Concrete piers holding house above river
    fillRect(eng, houseL, houseTop + 12, houseL + 1, floorY - 1, ID.concrete, false);
    fillRect(eng, houseR - 1, houseTop + 12, houseR, floorY - 1, ID.concrete, false);
    // Brick house with glass window & copper roof
    fillRect(eng, houseL, houseTop, houseR, houseTop + 12, ID.brick, false);
    fillRect(eng, houseL + 2, houseTop + 2, houseR - 2, houseTop + 10, 0, false);
    fillRect(eng, houseL + 5, houseTop + 4, houseR - 5, houseTop + 8, ID.glass, false);
    for (let ry = 0; ry < 5; ry++) {
      fillRect(eng, houseL - 1 + ry, houseTop - 1 - ry, houseR + 1 - ry, houseTop - 1 - ry, ID.copper, false);
    }
    // Wire from water wheel up into house lamps + incandescent tungsten bulb!
    fillRect(eng, ww1X, houseTop - 8, ww1X, ww1Y - 3, ID.wire, false);
    fillRect(eng, ww1X, houseTop - 8, houseL + 4, houseTop - 8, ID.wire, false);
    fillRect(eng, houseL + 4, houseTop - 8, houseL + 4, houseTop + 2, ID.wire, false);
    fillRect(eng, houseL + 3, houseTop + 2, houseR - 3, houseTop + 2, ID.wire, false);
    fillRect(eng, houseL + 4, houseTop + 3, houseL + 5, houseTop + 3, ID.lamp, false);
    fillRect(eng, houseR - 5, houseTop + 3, houseR - 4, houseTop + 3, ID.lamp, false);
    eng.setCell(Math.floor((houseL + houseR) * 0.5), houseTop + 3, ID.tungsten);
    eng.setCell(houseL + 6, houseTop + 9, ID.human);

    // RIGHT SIDE: Sleek Crystal-Clear Glass U-TUBE Communicating Vessel Demo!
    // Left arm starts tall, right arm starts low -> watch Pascal's Law equalize them LIVE!
    const uL = Math.floor(w * 0.77);
    const uR = Math.floor(w * 0.89);
    const uTop = Math.floor(h * 0.40);
    const uBot = floorY - 2;
    const armW = 4;
    fillRect(eng, uL, uTop, uL + 1, uBot, ID.reinforced_glass, false);
    fillRect(eng, uR - 1, uTop, uR, uBot, ID.reinforced_glass, false);
    fillRect(eng, uL, uBot - 1, uR, uBot, ID.reinforced_glass, false);
    // Clean hollow-frame U-tube divider (air inside, glass walls!) so it looks like real lab glassware!
    const divL = uL + armW + 2;
    const divR = uR - armW - 2;
    const divBot = uBot - 5;
    fillRect(eng, divL, uTop, divL + 1, divBot, ID.reinforced_glass, false);
    fillRect(eng, divR - 1, uTop, divR, divBot, ID.reinforced_glass, false);
    fillRect(eng, divL, divBot - 1, divR, divBot, ID.reinforced_glass, false);
    // Tall water in left arm, shallow in right arm -> equalizes smoothly right before your eyes!
    fillRect(eng, uL + 2, uTop + 5, divL - 1, uBot - 2, ID.water, false);
    fillRect(eng, divL, divBot + 1, divR, uBot - 2, ID.water, false);
    fillRect(eng, divR + 1, uBot - 8, uR - 2, uBot - 2, ID.water, false);

    drawCloud(eng, w * 0.18, h * 0.12, 14, 4, ID.rain_cloud);
    drawCloud(eng, w * 0.60, h * 0.13, 12, 3, ID.cloud);
  }

  // =========================================================================
  // 11. CHEMISTRY & ALCHEMY LAB (Lab de Química)
  //     4 live Sandboxels chemistry stations: Electrolysis (H2+O2), Vinegar +
  //     Baking Soda Volcano, Mentos + Soda Geyser & Gallium/Mercury/Soup!
  // =========================================================================
  function buildChemLab(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const benchY = Math.floor(h * 0.80);

    // Lab tiled concrete floor + sturdy oak bench
    fillRect(eng, 0, benchY + 6, w - 1, h - 1, ID.concrete, false);
    fillRect(eng, 0, benchY, w - 1, benchY + 5, ID.wood, false);

    function makeBeaker(cx, bw, bh) {
      const l = cx - bw, r = cx + bw, top = benchY - bh;
      fillRect(eng, l, top, l + 1, benchY - 1, ID.reinforced_glass, false);
      fillRect(eng, r - 1, top, r, benchY - 1, ID.reinforced_glass, false);
      fillRect(eng, l, benchY - 2, r, benchY - 1, ID.reinforced_glass, false);
      return { l: l + 2, r: r - 2, top, bot: benchY - 3 };
    }

    // Station 1: Electrolysis Cell (Salt Water + Battery -> H2 & O2 gas bubbles!)
    const b1 = makeBeaker(Math.floor(w * 0.14), 13, 26);
    fillRect(eng, b1.l, b1.top + 8, b1.r, b1.bot, ID.salt_water, false);
    fillRect(eng, b1.l + 3, b1.top - 1, b1.l + 4, b1.bot - 4, ID.copper, false);
    fillRect(eng, b1.r - 4, b1.top - 1, b1.r - 3, b1.bot - 4, ID.copper, false);
    fillRect(eng, b1.l + 3, b1.top - 2, b1.r - 3, b1.top - 2, ID.wire, false);
    eng.setCell(Math.floor((b1.l + b1.r) * 0.5), b1.top - 3, ID.battery);

    // Station 2: Baking Soda + Vinegar Foam Volcano (erupting!)
    const b2 = makeBeaker(Math.floor(w * 0.38), 14, 24);
    fillRect(eng, b2.l, b2.bot - 6, b2.r, b2.bot, ID.baking_soda, false);
    fillRect(eng, b2.l + 2, b2.top + 4, b2.r - 2, b2.top + 11, ID.vinegar, false);

    // Station 3: Soda Bottle + Mentos Geyser ready to drop!
    const b3 = makeBeaker(Math.floor(w * 0.62), 11, 32);
    fillRect(eng, b3.l, b3.top + 7, b3.r, b3.bot, ID.soda, false);
    // Mentos perched right at bottle neck (click/grab or watch it drop!)
    fillRect(eng, b3.l + 3, b3.top - 6, b3.r - 3, b3.top - 4, ID.mentos, false);

    // Station 4: Mercury + Floating Iron/Water + Warm Gallium + Primordial Soup!
    const b4 = makeBeaker(Math.floor(w * 0.85), 14, 24);
    fillRect(eng, b4.l, b4.bot - 6, b4.r, b4.bot, ID.mercury, false);
    fillRect(eng, b4.l, b4.bot - 12, b4.r, b4.bot - 7, ID.water, false);
    fillRect(eng, b4.l, b4.bot - 16, b4.r, b4.bot - 13, ID.oil, false);

    // Overhead shelf with Gallium ingot + Thermite ingredients (Rust + Aluminum)
    const shelfY = Math.floor(h * 0.28);
    fillRect(eng, Math.floor(w * 0.08), shelfY, Math.floor(w * 0.44), shelfY + 1, ID.wood, false);
    fillRect(eng, Math.floor(w * 0.12), shelfY - 6, Math.floor(w * 0.18), shelfY - 1, ID.gallium, false);
    fillRect(eng, Math.floor(w * 0.24), shelfY - 5, Math.floor(w * 0.29), shelfY - 1, ID.rust, false);
    fillRect(eng, Math.floor(w * 0.33), shelfY - 5, Math.floor(w * 0.39), shelfY - 1, ID.aluminum, false);

    // Overhead Primordial Soup dish + Tesla Coil!
    const dishL = Math.floor(w * 0.68), dishR = Math.floor(w * 0.90);
    fillRect(eng, dishL, shelfY - 8, dishL, shelfY, ID.glass, false);
    fillRect(eng, dishR, shelfY - 8, dishR, shelfY, ID.glass, false);
    fillRect(eng, dishL, shelfY, dishR, shelfY + 1, ID.glass, false);
    fillRect(eng, dishL + 1, shelfY - 5, dishR - 1, shelfY - 1, ID.primordial_soup, false);
    eng.setCell(Math.floor((dishL + dishR) * 0.5), shelfY - 14, ID.tesla);

    // Lab Scientist + Ceiling Neon Tube!
    eng.setCell(Math.floor(w * 0.50), benchY - 1, ID.human);
  }

  // =========================================================================
  // 12. LIVING TERRARIUM (Terrário Vivo)
  //     Cascading waterfall + sunflowers + wheat + cats, mice, chickens, bees,
  //     flytraps, coral reef with sharks & bioluminescent jellyfish!
  // =========================================================================
  function buildTerrarium(eng) {
    const w = eng.getWidth();
    const h = eng.getHeight();
    const waterY = Math.floor(h * 0.72);

    // Tiered rocky cliff on left -> lush meadow center -> deep reef lagoon right
    for (let x = 0; x < w; x++) {
      let surfY;
      if (x < w * 0.22) surfY = Math.floor(h * 0.42 + Math.sin(x * 0.12) * 2);
      else if (x < w * 0.30) surfY = Math.floor(h * 0.42 + ((x - w * 0.22) / (w * 0.08)) * (h * 0.22));
      else if (x < w * 0.64) surfY = Math.floor(h * 0.64 + Math.sin(x * 0.06) * 2.5);
      else if (x < w * 0.74) surfY = Math.floor(h * 0.64 + ((x - w * 0.64) / (w * 0.10)) * (h * 0.24));
      else surfY = Math.floor(h * 0.88);

      for (let y = surfY; y < h; y++) {
        if (y > h - 7) eng.setCell(x, y, ID.granite);
        else if (x < w * 0.28 && y < surfY + 10) eng.setCell(x, y, y < surfY + 2 ? ID.moss : ID.rock);
        else if (x > w * 0.62 && y < surfY + 5) eng.setCell(x, y, ID.sand);
        else if (y < surfY + 2 && surfY < waterY - 1) eng.setCell(x, y, ID.grass);
        else eng.setCell(x, y, ID.dirt);
      }
      if (surfY > waterY) {
        for (let y = waterY; y < surfY; y++) eng.setCell(x, y, ID.salt_water);
      }
    }

    // Mountain waterfall pouring from left cliff down into meadow stream & lagoon!
    const springX = Math.floor(w * 0.22);
    const cliffY = Math.floor(h * 0.42);
    // Rocky spring head with left lip channeling water cleanly over the right cliff edge!
    fillRect(eng, springX - 4, cliffY - 5, springX - 3, cliffY + 1, ID.rock, false);
    fillRect(eng, springX - 4, cliffY - 6, springX + 2, cliffY - 5, ID.rock, false);
    fillRect(eng, springX - 2, cliffY - 4, springX + 1, cliffY - 4, ID.spout, false);
    // Pre-seed initial waterfall curtain so it cascades from frame 1!
    for (let dy = 0; dy < Math.floor(h * 0.20); dy++) {
      const fx = springX + 1 + Math.floor(dy * 0.35);
      fillRect(eng, fx, cliffY - 2 + dy, fx + 1, cliffY - 2 + dy, ID.water, true);
    }
    fillRect(eng, w - 3, waterY - 1, w - 1, waterY + 1, ID.void, false); // keeps ocean level steady

    // Lush Flora: Trees, Sunflowers, Wheat patch, Bamboo & Flytrap!
    drawTree(eng, Math.floor(w * 0.10), cliffY - 1, 10);
    drawTree(eng, Math.floor(w * 0.54), Math.floor(h * 0.64), 12);
    for (let k = 0; k < 4; k++) eng.setCell(Math.floor(w * (0.35 + k * 0.03)), Math.floor(h * 0.63), ID.sunflower);
    for (let k = 0; k < 6; k++) eng.setCell(Math.floor(w * (0.44 + k * 0.015)), Math.floor(h * 0.63), ID.wheat);
    eng.setCell(Math.floor(w * 0.32), Math.floor(h * 0.63), ID.carnivorous_plant);
    eng.setCell(Math.floor(w * 0.60), Math.floor(h * 0.63), ID.carnivorous_plant);

    // Thriving Land & Sky Creatures: Cat, Mouse, Chicken, Farmer, Bees, Butterflies, Birds!
    eng.setCell(Math.floor(w * 0.42), Math.floor(h * 0.61), ID.human);
    eng.setCell(Math.floor(w * 0.38), Math.floor(h * 0.61), ID.cat);
    eng.setCell(Math.floor(w * 0.48), Math.floor(h * 0.61), ID.mouse);
    eng.setCell(Math.floor(w * 0.51), Math.floor(h * 0.61), ID.chicken);
    eng.setCell(Math.floor(w * 0.46), Math.floor(h * 0.61), ID.cheese);
    for (let k = 0; k < 4; k++) eng.setCell(Math.floor(w * (0.34 + k * 0.05)), Math.floor(h * 0.46), ID.bee);
    eng.setCell(Math.floor(w * 0.44), Math.floor(h * 0.35), ID.butterfly);
    eng.setCell(Math.floor(w * 0.60), Math.floor(h * 0.28), ID.bird);

    // Vibrant Ocean Reef: Coral, Kelp, Fish, Bioluminescent Jellyfish & Shark!
    for (let k = 0; k < 4; k++) eng.setCell(Math.floor(w * (0.76 + k * 0.05)), Math.floor(h * 0.87), k % 2 === 0 ? ID.coral : ID.kelp);
    for (let k = 0; k < 6; k++) eng.setCell(Math.floor(w * (0.75 + k * 0.035)), waterY + 5 + (k % 3) * 3, ID.fish);
    eng.setCell(Math.floor(w * 0.82), waterY + 9, ID.jellyfish);
    eng.setCell(Math.floor(w * 0.90), waterY + 8, ID.jellyfish);
    eng.setCell(Math.floor(w * 0.86), waterY + 12, ID.shark);
    eng.setCell(Math.floor(w * 0.78), waterY - 1, ID.duck);

    drawCloud(eng, w * 0.30, h * 0.14, 14, 4, ID.cloud);
    drawCloud(eng, w * 0.74, h * 0.16, 15, 4, ID.cloud);
  }

  // The opening scene: a pond to pour into, sand to dig, a cabin to burn and
  // a fuse waiting for someone to put fire on its loose end.
  function buildBackyard(eng) {
    const w = eng.getWidth(), h = eng.getHeight();
    const groundY = Math.floor(h * 0.78);
    const at = f => Math.floor(w * f);

    fillRect(eng, 0, h - 4, w - 1, h - 1, ID.rock);
    fillRect(eng, 0, groundY, w - 1, h - 5, ID.dirt);
    fillRect(eng, 0, groundY - 1, w - 1, groundY - 1, ID.grass);

    // Pond, lined with rock so it holds its water.
    const pondL = at(0.20), pondR = at(0.42);
    const depth = Math.max(8, Math.floor(h * 0.12));
    const bedY = Math.min(h - 6, groundY + depth);
    fillRect(eng, pondL - 2, groundY - 1, pondR + 2, bedY + 1, ID.rock);
    fillRect(eng, pondL, groundY - 1, pondR, bedY, 0);
    fillRect(eng, pondL, groundY, pondR, bedY, ID.water);
    fillRect(eng, pondL, bedY, pondR, bedY, ID.sand);
    eng.setCell(at(0.26), groundY - 1, ID.lily_pad);
    eng.setCell(at(0.35), groundY - 1, ID.lily_pad);
    eng.setCell(at(0.31), bedY - 2, ID.fish);

    // Sand heap, kept clear of the pond on narrow screens.
    const heapX = at(0.09);
    const heapH = Math.max(5, Math.min(Math.floor(h * 0.11), pondL - 4 - heapX));
    for (let k = 0; k < heapH; k++) {
      const half = heapH - k;
      fillRect(eng, heapX - half, groundY - 2 - k, heapX + half, groundY - 2 - k, ID.sand, true);
    }

    // Cabin.
    const cabL = at(0.52), cabR = Math.max(cabL + 12, at(0.64));
    const wallTop = groundY - Math.max(10, Math.floor(h * 0.14));
    fillRect(eng, cabL, wallTop, cabL + 1, groundY - 2, ID.wood);
    fillRect(eng, cabR - 1, wallTop, cabR, groundY - 2, ID.wood);
    fillRect(eng, cabL, groundY - 2, cabR, groundY - 2, ID.wood);
    const mid = (cabL + cabR) >> 1;
    for (let k = 0; k <= (cabR - cabL) / 2 + 2; k++) {
      const half = Math.floor((cabR - cabL) / 2) + 2 - k;
      if (half < 0) break;
      fillRect(eng, mid - half, wallTop - 1 - k, mid - Math.max(0, half - 1), wallTop - 1 - k, ID.brick);
      fillRect(eng, mid + Math.max(0, half - 1), wallTop - 1 - k, mid + half, wallTop - 1 - k, ID.brick);
    }

    // Window and chimney.
    const winY = wallTop + 3;
    fillRect(eng, cabR - 1, winY, cabR, winY + 3, ID.glass);
    const roofH = Math.floor((cabR - cabL) / 2) + 2;
    fillRect(eng, cabR - 5, wallTop - roofH, cabR - 4, wallTop - 5, ID.brick, true);

    // TNT crate on the right, fed by a fuse that ends in the open.
    const tntL = at(0.84), tntR = tntL + Math.max(3, Math.floor(w * 0.025));
    fillRect(eng, tntL, groundY - 5, tntR, groundY - 2, ID.tnt);
    fillRect(eng, at(0.70), groundY - 2, tntL - 1, groundY - 2, ID.fuse);

    // Trees only where there is room for them.
    if (w >= 200) drawTree(eng, at(0.47), groundY - 2, Math.max(10, Math.floor(h * 0.17)));
    drawPine(eng, at(0.95), groundY - 2, Math.max(8, Math.floor(h * 0.16)));
    eng.setCell(at(0.33), Math.floor(h * 0.30), ID.bird);
    eng.setCell(at(0.76), Math.floor(h * 0.48), ID.butterfly);
    for (const f of [0.15, 0.17, 0.45, 0.68, 0.90]) eng.setCell(at(f), groundY - 2, ID.flower);
    eng.setCell(at(0.57), groundY - 3, ID.rabbit);
  }

  function load(eng, dioramaId) {
    eng.clear();
    switch (dioramaId) {
      case 'backyard':  buildBackyard(eng); break;
      case 'hydro':     buildHydroDam(eng); break;
      case 'chemlab':   buildChemLab(eng); break;
      case 'terrarium': buildTerrarium(eng); break;
      case 'nuclear':   buildNuclearPlant(eng); break;
      case 'island':    buildIsland(eng); break;
      case 'campfire':  buildCampfire(eng); break;
      case 'aquarium':  buildAquarium(eng); break;
      case 'volcano':   buildVolcano(eng); break;
      case 'kitchen':   buildKitchen(eng); break;
      case 'storm':     buildStorm(eng); break;
      case 'workshop':  buildWorkshop(eng); break;
      case 'blast':     buildBlastRange(eng); break;
      case 'blank':
      default:
        break;
    }
  }

  return {
    LIST,
    load
  };
})();

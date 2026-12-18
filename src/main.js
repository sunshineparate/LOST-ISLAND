import Phaser from "phaser";

const WORLD_WIDTH = 1600;
const WORLD_HEIGHT = 1200;

const ITEMS = {
  wood: { label: "Wood", icon: "🪵" },
  stone: { label: "Stone", icon: "🪨" },
  berries: { label: "Berries", icon: "🍓" },
};

const BASE_AMOUNT = { wood: 2, stone: 1, berries: 1 };

const CHARACTER_DATA = {
  explorer: {
    name: "Maya",
    role: "EXPLORER",
    shirt: 0xe06b45,
    accent: 0xf2c46d,
    speed: 205,
    bonus: { speed: 1.08 },
    bonusText: "+8% move speed",
    ability: "Quick Scout",
    description: "Moves a little faster.",
  },
  builder: {
    name: "Kai",
    role: "BUILDER",
    shirt: 0x4c9b78,
    accent: 0xf2c46d,
    speed: 190,
    bonus: { wood: 2, stone: 2 },
    bonusText: "2× wood & stone",
    ability: "Strong Hands",
    description: "Gathers double wood and stone.",
  },
  hunter: {
    name: "Rin",
    role: "HUNTER",
    shirt: 0x6687bd,
    accent: 0xe7c36b,
    speed: 195,
    bonus: { berries: 2, reach: 1.4 },
    bonusText: "2× berries · wider reach",
    ability: "Keen Eyes",
    description: "Spots berries from farther away.",
  },
  medic: {
    name: "Noah",
    role: "MEDIC",
    shirt: 0xb66d9b,
    accent: 0xf4d18b,
    speed: 190,
    bonus: { all: 1.5 },
    bonusText: "+50% everything",
    ability: "Kind Heart",
    description: "Gathers 50% more of anything.",
  },
};

const chosenId = localStorage.getItem("lostIslandCharacter") || "explorer";
const chosenCharacter = CHARACTER_DATA[chosenId] ? chosenId : "explorer";

function loadInventory() {
  const fresh = { wood: 0, stone: 0, berries: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem("lostIslandInventory") || "{}");
    for (const key of Object.keys(fresh)) {
      if (Number.isFinite(saved[key])) fresh[key] = Math.max(0, Math.floor(saved[key]));
    }
  } catch {
    // Corrupted save — start fresh.
  }
  return fresh;
}

function loadTotalGathered() {
  const saved = Number(localStorage.getItem("lostIslandTotalGathered"));
  return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
}

const ui = {
  wood: document.querySelector("#wood"),
  stone: document.querySelector("#stone"),
  berries: document.querySelector("#berries"),
  total: document.querySelector("#total"),
  message: document.querySelector("#message"),
  characterName: document.querySelector("#character-name"),
  characterRole: document.querySelector("#character-role"),
  characterBonus: document.querySelector("#character-bonus"),
};

class IslandScene extends Phaser.Scene {
  constructor() {
    super("IslandScene");
    this.inventory = loadInventory();
    this.totalGathered = loadTotalGathered();
    this.nearbyResource = null;
    this.collectLockedUntil = 0;
    this.messageHoldUntil = 0;
    this.currentMessage = null;
  }

  create() {
    this.createTextures();
    this.drawIsland();
    this.resources = this.physics.add.staticGroup();
    this.createScenery();

    const data = CHARACTER_DATA[chosenCharacter];
    this.reach = 58 * (data.bonus.reach || 1);

    this.player = this.physics.add.sprite(800, 600, `${chosenCharacter}-idle`);
    this.player.setDepth(10);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(18, 20).setOffset(7, 17);
    this.player.setScale(1.35);
    this.physics.add.collider(this.player, this.obstacles);

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setZoom(1);

    this.keys = this.input.keyboard.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,E");
    this.input.keyboard.on("keydown-E", () => this.collectNearby());
    this.updateInventory();
    ui.characterName.textContent = data.name;
    ui.characterRole.textContent = data.role;
    ui.characterBonus.textContent = data.bonusText;

    const restored = Object.values(this.inventory).some((count) => count > 0);
    this.showMessage(
      restored
        ? `Welcome back, ${data.name}! Your saved inventory was restored.`
        : `${data.name} is ready! Explore and collect resources.`,
      2600,
    );
    this.addDecorations();
  }

  createTextures() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x3d9b59, 1);
    g.fillCircle(16, 18, 15);
    g.fillStyle(0x246f48, 1);
    g.fillCircle(11, 12, 8);
    g.generateTexture("tree", 32, 36);
    g.clear();

    g.fillStyle(0x89969a, 1);
    g.fillEllipse(18, 13, 31, 23);
    g.fillStyle(0xb7c2b8, 1);
    g.fillEllipse(12, 8, 10, 6);
    g.generateTexture("rock", 36, 26);
    g.clear();

    g.fillStyle(0x4b9c48, 1);
    g.fillCircle(14, 14, 13);
    g.fillStyle(0xd84c64, 1);
    g.fillCircle(9, 10, 3);
    g.fillStyle(0xd84c64, 1);
    g.fillCircle(18, 8, 3);
    g.fillStyle(0xd84c64, 1);
    g.fillCircle(17, 18, 3);
    g.generateTexture("berry", 28, 28);
    g.clear();

    Object.entries(CHARACTER_DATA).forEach(([id, data]) => {
      [0, 1, 2].forEach((frame) => {
        const bob = frame === 1 ? 1 : 0;
        g.clear();
        // Backpack
        g.fillStyle(0x76543b, 1);
        g.fillRoundedRect(4, 13 + bob, 7, 13, 3);
        // Legs move on walking frames
        g.fillStyle(0x35465a, 1);
        if (frame === 1) {
          g.fillRect(8, 24, 5, 8);
          g.fillRect(16, 23, 5, 8);
        } else if (frame === 2) {
          g.fillRect(7, 23, 5, 8);
          g.fillRect(17, 24, 5, 8);
        } else {
          g.fillRect(9, 24 + bob, 5, 8);
          g.fillRect(16, 24 + bob, 5, 8);
        }
        // Body and head
        g.fillStyle(data.shirt, 1);
        g.fillRoundedRect(6, 12 + bob, 17, 15, 5);
        g.fillStyle(0xf1c99e, 1);
        g.fillCircle(14, 8 + bob, 7);
        g.fillStyle(data.accent, 1);
        g.fillRoundedRect(7, 2 + bob, 15, 5, 3);
        // Face
        g.fillStyle(0x263b4a, 1);
        g.fillCircle(11, 8 + bob, 1);
        g.fillCircle(17, 8 + bob, 1);
        g.generateTexture(`${id}-frame-${frame}`, 28, 36);
      });
      this.anims.create({
        key: `${id}-walk`,
        frames: [0, 1, 2, 1].map((frame) => ({ key: `${id}-frame-${frame}` })),
        frameRate: 8,
        repeat: -1,
      });
      this.anims.create({
        key: `${id}-idle`,
        frames: [{ key: `${id}-frame-0` }],
        frameRate: 1,
      });
    });
    g.destroy();
  }

  drawIsland() {
    const g = this.add.graphics();
    g.fillStyle(0x167b91, 1);
    g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    g.lineStyle(3, 0x4aa7ae, 0.45);
    for (let y = 70; y < WORLD_HEIGHT; y += 110) {
      for (let x = 50 + (y % 2) * 45; x < WORLD_WIDTH; x += 170) {
        g.beginPath();
        g.arc(x, y, 18, 0.2, 2.7, false);
        g.strokePath();
      }
    }
    g.fillStyle(0xd9bd78, 1);
    g.fillEllipse(800, 600, 1370, 980);
    g.fillStyle(0x79ad59, 1);
    g.fillEllipse(800, 600, 1190, 820);
    g.fillStyle(0x6da653, 0.6);
    g.fillEllipse(770, 570, 920, 590);
    g.destroy();
    this.physics.world.setBounds(
      115,
      115,
      WORLD_WIDTH - 230,
      WORLD_HEIGHT - 230,
    );
  }

  createScenery() {
    this.obstacles = this.physics.add.staticGroup();
    const trees = [
      [330, 300],
      [430, 235],
      [560, 290],
      [1040, 250],
      [1190, 330],
      [1320, 460],
      [300, 700],
      [420, 850],
      [560, 960],
      [1050, 930],
      [1210, 820],
      [1350, 690],
      [720, 260],
      [900, 350],
      [930, 850],
      [760, 960],
      [620, 520],
      [1120, 570],
    ];
    trees.forEach(([x, y]) => {
      const tree = this.add.image(x, y, "tree").setScale(1.35).setDepth(3);
      this.obstacles.add(tree);
      tree.body.setSize(15, 13).setOffset(8, 18);
    });
    const rocks = [
      [680, 360],
      [720, 390],
      [990, 650],
      [1030, 675],
      [520, 650],
      [550, 680],
      [850, 820],
    ];
    rocks.forEach(([x, y]) => {
      const rock = this.add.image(x, y, "rock").setDepth(2);
      this.obstacles.add(rock);
      rock.body.setSize(25, 16).setOffset(5, 5);
    });
    const berries = [
      [460, 460],
      [500, 475],
      [1160, 500],
      [1200, 515],
      [680, 760],
      [720, 775],
      [940, 480],
      [970, 495],
    ];
    berries.forEach(([x, y]) => this.addResource(x, y, "berries", "berry", BASE_AMOUNT.berries));
    [
      [370, 550],
      [1280, 580],
      [820, 300],
      [820, 900],
    ].forEach(([x, y]) => this.addResource(x, y, "wood", "tree", BASE_AMOUNT.wood));
    [
      [600, 400],
      [1000, 760],
      [450, 780],
      [1150, 380],
    ].forEach(([x, y]) => this.addResource(x, y, "stone", "rock", BASE_AMOUNT.stone));
  }

  addResource(x, y, type, texture, amount) {
    const item = this.add.image(x, y, texture).setDepth(4);
    item.setScale(texture === "tree" ? 0.9 : 0.85);
    item.setData({ type, amount, base: amount, texture, available: true });
    this.physics.add.existing(item, true);
    item.body.setCircle(19);
    this.resources.add(item);
    item.setInteractive({ useHandCursor: true });
    item.on("pointerdown", () => {
      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        item.x,
        item.y,
      );
      if (distance < this.reach + 20) this.collectResource(item);
      else this.showMessage("Move closer to collect that resource.");
    });
    return item;
  }

  addDecorations() {
    this.add
      .text(800, 600, "🌴  LOST ISLAND  🌴", {
        fontFamily: "Nunito, sans-serif",
        fontSize: "25px",
        color: "#315b38",
        fontStyle: "900",
        stroke: "#d8e7a6",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(1)
      .setAlpha(0.55);
    this.add
      .text(800, 655, "Explore • Gather • Survive", {
        fontFamily: "Nunito, sans-serif",
        fontSize: "16px",
        color: "#315b38",
        stroke: "#d8e7a6",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(1)
      .setAlpha(0.55);
  }

  update() {
    if (!this.player || !this.keys) return;
    const speed = CHARACTER_DATA[chosenCharacter].speed;
    let vx = 0,
      vy = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) vx -= 1;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) vx += 1;
    if (this.keys.W.isDown || this.keys.UP.isDown) vy -= 1;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) vy += 1;
    const vector = new Phaser.Math.Vector2(vx, vy);
    if (vector.length() > 0) vector.normalize().scale(speed);
    this.player.setVelocity(vector.x, vector.y);

    if (vector.length() > 0) {
      this.player.anims.play(`${chosenCharacter}-walk`, true);
      if (vx !== 0) this.player.setFlipX(vx < 0);
    } else {
      this.player.anims.play(`${chosenCharacter}-idle`, true);
    }

    this.nearbyResource = null;
    let closest = 9999;
    this.resources.getChildren().forEach((item) => {
      if (!item.active || !item.getData("available")) return;
      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        item.x,
        item.y,
      );
      if (distance < this.reach && distance < closest) {
        closest = distance;
        this.nearbyResource = item;
      }
    });
    if (
      this.nearbyResource &&
      this.time.now >= this.messageHoldUntil
    ) {
      this.showMessage(
        `Press E to gather ${ITEMS[this.nearbyResource.getData("type")].label.toLowerCase()}.`,
      );
    }
  }

  collectNearby() {
    if (this.time.now < this.collectLockedUntil) return;
    if (this.nearbyResource) this.collectResource(this.nearbyResource);
    else this.showMessage("No resources nearby. Explore the island!");
  }

  collectResource(item) {
    if (this.time.now < this.collectLockedUntil) return;
    if (!item.active || !item.getData("available")) return;
    this.collectLockedUntil = this.time.now + 450;

    const type = item.getData("type");
    const bonus = CHARACTER_DATA[chosenCharacter].bonus;
    const multiplier = bonus[type] ?? bonus.all ?? 1;
    const amount = Math.max(1, Math.round(item.getData("amount") * multiplier));

    const { x, y } = item;
    const texture = item.getData("texture");
    const base = item.getData("base");

    this.inventory[type] += amount;
    this.totalGathered += amount;
    this.saveProgress();
    item.destroy();
    this.updateInventory();
    this.spawnFloatText(x, y, `${ITEMS[type].icon} +${amount}`);
    this.showMessage(`+${amount} ${ITEMS[type].label} gathered!`, 1800);
    this.nearbyResource = null;

    // Resources regrow after a while so the island never runs dry.
    this.time.delayedCall(Phaser.Math.Between(14000, 24000), () => {
      const regrown = this.addResource(x, y, type, texture, base);
      regrown.setAlpha(0);
      this.tweens.add({ targets: regrown, alpha: 1, duration: 600 });
    });
  }

  spawnFloatText(x, y, text) {
    const label = this.add
      .text(x, y - 22, text, {
        fontFamily: "Nunito, sans-serif",
        fontSize: "15px",
        fontStyle: "900",
        color: "#fffbe8",
        stroke: "#2c4a33",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: label,
      y: y - 58,
      alpha: 0,
      duration: 900,
      ease: "Cubic.easeOut",
      onComplete: () => label.destroy(),
    });
  }

  saveProgress() {
    localStorage.setItem("lostIslandInventory", JSON.stringify(this.inventory));
    localStorage.setItem("lostIslandTotalGathered", String(this.totalGathered));
  }

  updateInventory() {
    ui.wood.textContent = this.inventory.wood;
    ui.stone.textContent = this.inventory.stone;
    ui.berries.textContent = this.inventory.berries;
    ui.total.textContent =
      this.inventory.wood + this.inventory.stone + this.inventory.berries;
  }

  showMessage(message, holdMs = 0) {
    if (message !== this.currentMessage) {
      this.currentMessage = message;
      ui.message.textContent = message;
    }
    this.messageHoldUntil = holdMs ? this.time.now + holdMs : 0;
  }
}

const config = {
  type: Phaser.AUTO,
  parent: "game",
  width: 960,
  height: 600,
  backgroundColor: "#167b91",
  physics: { default: "arcade", arcade: { debug: false } },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [IslandScene],
};

new Phaser.Game(config);

// main.js
const canvas = document.getElementById("canvas");
const statusText = document.getElementById("status-text");
const inputField = document.getElementById("node-val");

const TIME_MULTIPLIER = 2; 
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms * TIME_MULTIPLIER));

let isAnimating = false; 
const MAX_DEPTH = 7; // 🚀 從原本的 5 放寬到 7 (因為畫布變大了)

class TreeNode {
    constructor(value) {
        this.value = value;
        this.left = null;
        this.right = null;
        this.x = 0;      
        this.y = 0;      
        this.height = 1; 
    }
}

let root = null; 

function getHeight(node) { return node ? node.height : 0; }
function getBalance(node) { return node ? getHeight(node.left) - getHeight(node.right) : 0; }

function rightRotate(y) {
    let x = y.left;
    let T2 = x.right;
    x.right = y;
    y.left = T2;
    y.height = Math.max(getHeight(y.left), getHeight(y.right)) + 1;
    x.height = Math.max(getHeight(x.left), getHeight(x.right)) + 1;
    return x; 
}

function leftRotate(x) {
    let y = x.right;
    let T2 = y.left;
    y.left = x;
    x.right = T2;
    x.height = Math.max(getHeight(x.left), getHeight(x.right)) + 1;
    y.height = Math.max(getHeight(y.left), getHeight(y.right)) + 1;
    return y; 
}

// 找尋樹的最小值 (給刪除功能替換節點用的)
function getMinValueNode(node) {
    let current = node;
    while (current.left !== null) {
        current = current.left;
    }
    return current;
}

function renderNode(node) {
    let nodeGroup = document.getElementById(`node-${node.value}`);
    let bf = getBalance(node); 
    
    if (!nodeGroup) {
        nodeGroup = document.createElement("div");
        nodeGroup.className = "node-group";
        nodeGroup.id = `node-${node.value}`;
        nodeGroup.innerHTML = `
            <div class="circle">${node.value}</div>
            <div class="bf-label" id="bf-${node.value}">BF: ${bf}</div>
        `;
        canvas.appendChild(nodeGroup);
    } else {
        document.getElementById(`bf-${node.value}`).innerText = `BF: ${bf}`;
    }
    
    nodeGroup.style.left = `${node.x}px`;
    nodeGroup.style.top = `${node.y}px`;
}

function drawLine(id, x1, y1, x2, y2) {
    const currentSvgCanvas = document.getElementById("svg-canvas");
    let line = document.getElementById(`line-${id}`);
    if (!line) {
        line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.id = `line-${id}`;
        currentSvgCanvas.appendChild(line);
    }
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
}

function calculatePositions(node, x, y, offset) {
    if (!node) return;
    node.x = x;
    node.y = y;
    calculatePositions(node.left, x - offset, y + 80, offset / 1.8);
    calculatePositions(node.right, x + offset, y + 80, offset / 1.8);
}

function renderTree(node) {
    if (!node) return;
    renderNode(node);
    if (node.left) {
        drawLine(`${node.value}-${node.left.value}`, node.x, node.y, node.left.x, node.left.y);
        renderTree(node.left);
    }
    if (node.right) {
        drawLine(`${node.value}-${node.right.value}`, node.x, node.y, node.right.x, node.right.y);
        renderTree(node.right);
    }
}

function updateVisuals() {
    document.getElementById("svg-canvas").innerHTML = ""; 
    
    // 🚀 動態抓取目前畫布的實際寬度
    const canvasWidth = canvas.clientWidth; 
    
    // 參數說明：
    // X = canvasWidth / 2 (讓根節點永遠在畫布正中間)
    // Y = 50 (距離頂部 50px)
    // Offset = canvasWidth / 4 (讓第一層子節點的左右張開幅度，根據畫布大小自動縮放)
    calculatePositions(root, canvasWidth / 2, 50, canvasWidth / 4);
    
    renderTree(root);
}

// 🌟 修改：加入 depth 參數來檢查邊界限制
async function insertNode(node, val, depth = 1) {
    // 防呆：超過最大深度
    if (depth > MAX_DEPTH) {
        throw new Error("DEPTH_LIMIT");
    }

    if (!node) return new TreeNode(val);

    statusText.innerText = `與 ${node.value} 進行比較...`;
    const currentElement = document.getElementById(`node-${node.value}`);
    if (currentElement) currentElement.classList.add("highlight");
    await delay(500);
    if (currentElement) currentElement.classList.remove("highlight");

    if (val < node.value) {
        node.left = await insertNode(node.left, val, depth + 1);
    } else if (val > node.value) {
        node.right = await insertNode(node.right, val, depth + 1);
    } else {
        statusText.innerText = `數字 ${val} 已經存在了！`;
        return node; 
    }

    node.height = 1 + Math.max(getHeight(node.left), getHeight(node.right));
    let balance = getBalance(node);

    if (balance > 1 || balance < -1) {
        document.getElementById(`node-${node.value}`).classList.add("alert");
        updateVisuals(); 
        await delay(800); 
    }

    if (balance > 1 && val < node.left.value) {
        statusText.innerText = `⚠️ ${node.value} 失衡 (LL 型)，準備執行右旋！`;
        await delay(1500); 
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return rightRotate(node);
    }

    if (balance < -1 && val > node.right.value) {
        statusText.innerText = `⚠️ ${node.value} 失衡 (RR 型)，準備執行左旋！`;
        await delay(1500); 
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return leftRotate(node);
    }

    if (balance > 1 && val > node.left.value) {
        statusText.innerText = `⚠️ ${node.value} 失衡 (LR 型)，先對左子樹執行左旋...`;
        await delay(1500); 
        node.left = leftRotate(node.left);
        updateVisuals(); 
        await delay(1200);

        statusText.innerText = `接著整體執行右旋！`;
        await delay(1000); 
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return rightRotate(node);
    }

    if (balance < -1 && val < node.right.value) {
        statusText.innerText = `⚠️ ${node.value} 失衡 (RL 型)，先對右子樹執行右旋...`;
        await delay(1500); 
        node.right = rightRotate(node.right);
        updateVisuals();
        await delay(1200);

        statusText.innerText = `接著整體執行左旋！`;
        await delay(1000); 
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return leftRotate(node);
    }

    return node; 
}

// 🌟 新增：Boss 級的刪除邏輯
async function deleteNode(node, val) {
    if (!node) {
        statusText.innerText = `找不到數字 ${val}，無法刪除！`;
        return node;
    }

    // 動畫：尋找要刪除的節點
    const currentElement = document.getElementById(`node-${node.value}`);
    if (currentElement) currentElement.classList.add("highlight");
    await delay(500);
    if (currentElement) currentElement.classList.remove("highlight");

    if (val < node.value) {
        node.left = await deleteNode(node.left, val);
    } else if (val > node.value) {
        node.right = await deleteNode(node.right, val);
    } else {
        // 找到了要刪除的節點！
        statusText.innerText = `找到目標 ${val}，執行刪除...`;
        await delay(1000);

        // 情境 1 & 2: 沒有子節點，或只有一個子節點
        if (!node.left || !node.right) {
            let temp = node.left ? node.left : node.right;
            
            // 從畫面中直接拔除這個 HTML 元素
            let domToRemove = document.getElementById(`node-${node.value}`);
            if(domToRemove) domToRemove.remove();

            if (!temp) {
                temp = node;
                node = null;
            } else {
                node = temp;
            }
        } else {
            // 情境 3: 有兩個子節點
            statusText.innerText = `節點有兩個小孩，尋找右子樹的最小值來替換...`;
            let temp = getMinValueNode(node.right);
            await delay(1000);

            statusText.innerText = `將 ${node.value} 替換成 ${temp.value}`;
            
            // 視覺化神技：先在畫面中刪除原本的根元素，等一下原本在底下的 temp 元素會自己飛上來！
            let domToRemove = document.getElementById(`node-${node.value}`);
            if(domToRemove) domToRemove.remove();

            node.value = temp.value; 
            
            // 遞迴去刪掉原本底下的那個替身
            node.right = await deleteNode(node.right, temp.value);
        }
    }

    // 如果樹刪到變成空的了
    if (!node) return node;

    // 刪除後，依然要沿路回溯檢查並執行平衡！
    node.height = Math.max(getHeight(node.left), getHeight(node.right)) + 1;
    let balance = getBalance(node);

    if (balance > 1 || balance < -1) {
        document.getElementById(`node-${node.value}`).classList.add("alert");
        updateVisuals();
        await delay(1000);
    }

    // LL 型
    if (balance > 1 && getBalance(node.left) >= 0) {
        statusText.innerText = `⚠️ 刪除引發失衡 (LL)，執行右旋！`;
        await delay(1000);
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return rightRotate(node);
    }
    // LR 型
    if (balance > 1 && getBalance(node.left) < 0) {
        statusText.innerText = `⚠️ 刪除引發失衡 (LR)，先左旋再右旋！`;
        await delay(1000);
        node.left = leftRotate(node.left);
        updateVisuals();
        await delay(1000);
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return rightRotate(node);
    }
    // RR 型
    if (balance < -1 && getBalance(node.right) <= 0) {
        statusText.innerText = `⚠️ 刪除引發失衡 (RR)，執行左旋！`;
        await delay(1000);
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return leftRotate(node);
    }
    // RL 型
    if (balance < -1 && getBalance(node.right) > 0) {
        statusText.innerText = `⚠️ 刪除引發失衡 (RL)，先右旋再左旋！`;
        await delay(1000);
        node.right = rightRotate(node.right);
        updateVisuals();
        await delay(1000);
        document.getElementById(`node-${node.value}`).classList.remove("alert");
        return leftRotate(node);
    }

    return node;
}

// 統一管理按鈕的入口函數
async function handleAction(action) {
    if (isAnimating) return;
    
    const val = parseInt(inputField.value);
    if (isNaN(val)) {
        alert("請輸入有效的數字！");
        return;
    }
    
    inputField.value = ""; 
    isAnimating = true;

    if (action === 'insert') {
        try {
            root = await insertNode(root, val, 1);
        } catch (e) {
            if (e.message === "DEPTH_LIMIT") {
                statusText.innerText = `❌ 插入失敗！超過畫布限制 (最大深度 5)。`;
                alert("為了確保視覺化效果，禁止插入超過 5 層的節點！");
            }
        }
    } else if (action === 'delete') {
        if (!root) {
            statusText.innerText = "樹是空的，無可刪除！";
        } else {
            root = await deleteNode(root, val);
        }
    }

    updateVisuals();
    await delay(1000);
    statusText.innerText = "請選擇下一步操作";
    isAnimating = false;
}

function clearTree() {
    if (isAnimating) return;
    root = null;
    document.getElementById("svg-canvas").innerHTML = "";
    const nodes = document.querySelectorAll(".node-group");
    nodes.forEach(n => n.remove());
    statusText.innerText = "畫布已清空";
}
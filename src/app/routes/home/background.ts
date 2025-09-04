import _ from 'lodash';

export class BackgroundDrawer {
  el: HTMLElement;
  gradientColor: string[];
  width: number;
  height: number;
  cvs: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  timer: any;
  img: HTMLImageElement;

  constructor(el: HTMLElement, color?: string[]) {
    if (!el) {
      return
    }
    this.el = el;
    this.gradientColor = color || ['#68c3cc', '#6ba0ee', '#a7eeb8'];
    // this.gradientColor = option.color || ['#a7eeb8', '#68c3cc', '#6ba0ee'];
    this.width = this.el.offsetWidth;
    this.height = this.el.offsetHeight;
    window.addEventListener('resize', this.resize)
    this.loadImage();
  }

  destroy() {
    window.removeEventListener('resize', this.resize)
  }

  drawInit() {
    this.setCanvas();
  }

  loadImage() {
    const img = new Image();
    img.src = '/assets/line-bg.png'
    img.onload = () => {
      this.img = img;
    }
  }

  setCanvas() {
    var cvs = this.cvs = document.createElement('canvas');
    cvs.width = this.width;
    cvs.height = this.height;
    cvs.style.opacity = '.3'
    this.el.appendChild(cvs);
    var ctx = this.ctx = cvs.getContext('2d');
    this.setStyle(ctx);
    this.painter(ctx);
  }

  setStyle(ctx) {
    var gradient = ctx.createLinearGradient(0, 0, this.width, 0);
    var me = this;
    this.gradientColor.forEach(function (v, k) {
      gradient.addColorStop(k / (me.gradientColor.length - 1), v);
    });
    /*gradient.addColorStop(0,'#97ffaf');
    gradient.addColorStop(0.5,'#99dce3');
    gradient.addColorStop(1,'#4c94ff');*/
    ctx.fillStyle = gradient;
  }

  painter(ctx) {
    var p = Math.PI;
    var n = 12;
    var h = this.height * .85;
    var me = this;
    var speed = 0.004;
    var arr = [];
    for (var i = 0; i < n; i++) {
      arr.push(Math.random() * (p));
    }
    this.timer = setInterval( () => {

      ctx.clearRect(0, 0, me.width, me.height);
      ctx.beginPath();
      arr[0] = arr[0] + speed;
      ctx.moveTo(0, h + 40 * Math.sin(p * arr[0]));
      for (var i = 1; i < n; i++) {
        arr[i] = arr[i] + speed;
        ctx.lineTo((i + 1) * me.width / n, h + 20 * Math.sin(p * arr[i]))
      }
      ctx.lineTo(me.width, me.height);
      ctx.lineTo(0, me.height);
      ctx.lineTo(0, h + 40 * Math.sin(p * arr[0]));
      ctx.fill();
      if (this.img?.complete) ctx.drawImage(this.img, 0, 0, me.width, me.height)
    }, 60);
  }

  resize = _.debounce(() => {
    this.width = this.cvs.width = document.documentElement.offsetWidth;
    this.height = this.cvs.height = document.documentElement.offsetHeight;
    if (this.timer) clearInterval(this.timer);
    // this.ctx.clearRect(0,0,this.width,this.height);
    this.setStyle(this.ctx);
    this.painter(this.ctx)
  }, 500)
}


export class FunctionQueue {
  private queue = [];
  private runningFunc = 0;
  constructor (public max: number = 2) {}

  add (task: Function) {
    this.queue.push(task)
    this.run()
  }

  next () {
    this.runningFunc--
    this.run()
  }

  clear () {
    this.queue.splice(0, this.queue.length)
    this.runningFunc = 0
  }

  private run () {
    setTimeout(() => {
      while (this.runningFunc < this.max && this.queue.length) {
        const fn = this.queue.shift()
        this.runningFunc++
        fn && fn()
      }
    })
  }
}

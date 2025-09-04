import * as EventEmitter from "events";

class PasteImage extends EventEmitter {
  _initialized = false;
  _pasteCatcher!: HTMLDivElement;
  constructor() {
    super();
    this._init()
  }

  _clipboardSupported () {
    return window.Clipboard;
  }

  _pasteCatcherFocus = () => {
    if (document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      this._pasteCatcher.focus();
    }
  };

  _listenForClick () {
    var self = this;

    // Make sure it is always in focus. We ignore code coverage for this area as there does not appear
    // to be an easy cross-browser way of triggering a click event on the document
    //
    /* istanbul ignore next */
    document.addEventListener('click', this._pasteCatcherFocus);
  }

  _createPasteCatcherIfNeeded () {
    // We start by checking if the browser supports the Clipboard object. If not, we need to create a
    // contenteditable element that catches all pasted data
    if (!this._clipboardSupported()) {
      this._pasteCatcher = document.createElement('div');

      // Firefox allows images to be pasted into contenteditable elements
      this._pasteCatcher.setAttribute('contenteditable', '');

      // We can hide the element and append it to the body,
      this._pasteCatcher.style.opacity = '0';
      this._pasteCatcher.style.width = '0px';
      this._pasteCatcher.style.height = '0px';
      this._pasteCatcher.style.overflow = 'hidden';
      this._pasteCatcher.style.right = '0px';
      this._pasteCatcher.style.position = 'fixed';
      this._pasteCatcher.style.bottom = '0px';

      // Use absolute positioning so that the paste catcher doesn't take up extra space. Note: we
      // cannot set style.display='none' as this will disable the functionality.

      document.body.appendChild(this._pasteCatcher);

      this._pasteCatcher.focus();
      this._listenForClick();
    }
  }

  _listenForPaste () {
    var self = this;

    // Add the paste event listener. We ignore code coverage for this area as there does not appear to
    // be a cross-browser way of triggering a pase event
    //
    /* istanbul ignore next */
    window.addEventListener('paste', this._pasteHandler);
  }

  _pasteHandler =  (e: any) => {
    // Starting to paste image
    this.emit('pasting-image', e);

    // We need to check if event.clipboardData is supported (Chrome)
    if (e.clipboardData && e.clipboardData.items) {
      // Get the items from the clipboard
      var items = e.clipboardData.items;

      // Loop through all items, looking for any kind of image
      for (var i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          // We need to represent the image as a file
          var blob = items[i].getAsFile();

          // Use a URL or webkitURL (whichever is available to the browser) to create a temporary URL
          // to the object
          var URLObj = this._getURLObj();
          var source = URLObj.createObjectURL(blob);

          // The URL can then be used as the source of an image
          this._createImage(source);
        }
      }
      // If we can't handle clipboard data directly (Firefox), we need to read what was pasted from
      // the contenteditable element
    } else {
      this._checkInputOnNextTick();
    }
  }
  _init () {
    this._createPasteCatcherIfNeeded();
    this._listenForPaste();
    this._initialized = true;
  }

  _checkInputOnNextTick () {
    var self = this;
    // This is a cheap trick to make sure we read the data AFTER it has been inserted.
    setTimeout(function () {
      self._checkInput();
    }, 1);
  }

  _getURLObj () {
    return window.URL || window.webkitURL;
  }

  _checkInput () {
    // Store the pasted content in a variable
    var child = this._pasteCatcher.children[0];

    // Clear the inner html to make sure we're always getting the latest inserted content
    this._pasteCatcher.innerHTML = '';

    if (child) {
      // If the user pastes an image, the src attribute will represent the image as a base64 encoded
      // string.
      if (child.tagName === 'IMG') {
        this._createImage((child as HTMLImageElement).src);
      }
    }
  }

  _createImage (source: string) {

    const  pastedImage = new Image();
    pastedImage.onload = () => {
      imageToFile(pastedImage).then(v => {
        this.emit('paste-image', v);
      })
    };
    pastedImage.src = source;
  }

  destroy () {
    this._pasteCatcher?.remove();
    document.removeEventListener('click', this._pasteCatcherFocus);
    window.removeEventListener('paste', this._pasteHandler);
  }
}


export default PasteImage



export function imageToBlob(img: HTMLImageElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const cvs = document.createElement('canvas');
    cvs.width = img.width;
    cvs.height = img.height;
    cvs.getContext('2d')?.drawImage(img, 0, 0, img.width, img.height);
    cvs.toBlob((bolb) => {
      bolb ? resolve(bolb) : reject()
    });
  })
}

export async function imageToFile(img: HTMLImageElement): Promise<File> {
  const blob = await imageToBlob(img)
  return new File([blob], 'x.png', {type: 'image/png'})
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      resolve(img);
    }
    img.onerror = (e) => {
      console.error(e);
      reject(e)
    }
  });
}

export async function loadImageFile(url: string) {
  const img = await loadImage(url);
  return await imageToFile(img);
}

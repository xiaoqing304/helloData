import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  forwardRef,
  Input,
  OnDestroy,
  OnInit
} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {InputBoolean} from "ng-zorro-antd";
import {editor} from "monaco-editor";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sql-input',
  templateUrl: './sql-input.component.html',
  styleUrls: ['./sql-input.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SqlInputComponent),
      multi: true
    }
  ]
})
export class SqlInputComponent implements OnInit, OnDestroy, ControlValueAccessor {

  value: string = '';
  editor: editor.ICodeEditor;

  @Input() @InputBoolean() disabled;
  constructor(
    private cdr: ChangeDetectorRef
  ) { }

  onChange: (v: string) => void = () => {};
  onTouched: () => void = () => {};

  writeValue(value: string) {
    this.value = value || '';
  }
  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
  }
  registerOnChange(fn: (v: string) => void) {
    this.onChange = fn;
  }
  registerOnTouched(fn: any) {
    this.onTouched = fn;
  }


  ngOnInit(): void {
  }
  ngOnDestroy() {
    this.editor.dispose();
  }

  editorInitialized(codeEditor: editor.ICodeEditor) {
    console.log('INIT', codeEditor)
    this.editor = codeEditor;
    codeEditor.onDidBlurEditorText(() => {
      const val = codeEditor.getValue();
      console.log('onBlur', val);
      this.value = val;
      this.onChange(val);
    })
  }
}

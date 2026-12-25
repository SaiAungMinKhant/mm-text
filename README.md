# mm-text

Myanmar text that is never cut, on the web and in React Native.

ဝဘ်ဆိုက်နှင့် React Native တွင် မြန်မာစာ အပေါ်အောက် ပြတ်မသွားစေရန်။

![The same words in Burmese, Shan, Mon and Karen: cut without mm-text, whole with it](docs/before-after.png)

Myanmar letters are taller than English ones, so a line made for English cuts them.
mm-text finds the Myanmar text and gives it a taller line. English stays as it was.

```sh
npm install mm-text
```

On the web, call it once:

```js
import { markMyanmar } from "mm-text";
import "mm-text/style.css";

markMyanmar();
```

In React Native, use it in place of `Text` and `TextInput`:

```jsx
import { MmText, MmTextInput } from "mm-text/native";

<MmText font="NotoSans" mmFont="NotoSansMyanmar">Hello မင်္ဂလာပါ</MmText>
```

Tested in Chrome, Firefox, Safari's engine and on Android. Not tested on iPhone.

[MIT](LICENSE)

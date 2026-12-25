# mm-text

[Read in English](README.md)

ဝဘ်ဆိုက်နှင့် React Native တွင် မြန်မာစာ အပေါ်အောက် ပြတ်မသွားစေရန်။

![mm-text မသုံးမီ ပြတ်နေသော စာနှင့် သုံးပြီးနောက် ပြည့်စုံသော စာ](docs/before-after.png)

မြန်မာစာလုံးများသည် အင်္ဂလိပ်စာလုံးများထက် ပိုမြင့်သဖြင့် အင်္ဂလိပ်စာအတွက် လုပ်ထားသော စာကြောင်းတွင် ပြတ်သွားတတ်သည်။
mm-text သည် မြန်မာစာကို ရှာပြီး လုံလောက်သော စာကြောင်းအမြင့် ပေးသည်။ အင်္ဂလိပ်စာကို မပြောင်းပါ။

```sh
npm install mm-text
```

ဝဘ်ဆိုက်တွင် တစ်ကြိမ်သာ ခေါ်ရန် လိုသည်။

```js
import { markMyanmar } from "mm-text";
import "mm-text/style.css";

markMyanmar();
```

React Native တွင် `Text` နှင့် `TextInput` အစား သုံးပါ။

```jsx
import { MmText, MmTextInput } from "mm-text/native";

<MmText font="NotoSans" mmFont="NotoSansMyanmar">Hello မင်္ဂလာပါ</MmText>
```

Chrome၊ Firefox၊ Safari ၏ အင်ဂျင်နှင့် Android 17 (emulator) တွင် စမ်းသပ်ပြီးပါပြီ။ iPhone တွင် မစမ်းသပ်ရသေးပါ။

[MIT](LICENSE)

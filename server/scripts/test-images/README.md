# Test photos for the AI check

Cases 23 to 28 in `../ai-test-cases.json` use the photos in this folder. Their text is vague on
purpose, so the AI has to understand the photo to pick the right service.

To add your own, put the photo here and add a test case that uses the file name:

```json
{
  "id": 29,
  "text": "eta thik korte hobe",
  "images": ["my-photo.jpg"],
  "expect": { "serviceId": "electrician" }
}
```

Cases whose photo is missing are skipped. Do not add photos that show people's faces or house numbers.

## Where the photos come from

All six are free-licence photos from Wikimedia Commons. They were made smaller (1024 pixels on the
long side) and their camera data was removed; nothing else was changed.

| File                       | Original on Wikimedia Commons                                                                                                                            | Author       | Licence                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------- |
| `leaking-tap.jpg`          | [Franke faucet FF 380 kitchen sink showing drip](https://commons.wikimedia.org/wiki/File:Franke_faucet_FF_380_kitchen_sink_showing_drip.jpg)             | Tomwsulcer   | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)   |
| `burnt-socket.jpg`         | [Burned Receptacle](https://commons.wikimedia.org/wiki/File:Burned_Receptacle.jpg)                                                                       | Karl Palutke | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| `damp-wall.jpg`            | [Rising-damp](https://commons.wikimedia.org/wiki/File:Rising-damp.jpg)                                                                                   | Kebabknight  | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `broken-door-lock.jpg`     | [Broken door lock](https://commons.wikimedia.org/wiki/File:Broken_door_lock.JPG)                                                                         | SeppVei      | Public domain                                                   |
| `ac-unit.jpg`              | [Panasonic AIR CONDITIONER INDOOR UNIT CS-C10KJ2 (2)](<https://commons.wikimedia.org/wiki/File:Panasonic_AIR_CONDITIONER_INDOOR_UNIT_CS-C10KJ2_(2).jpg>) | Dinkun Chen  | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `burnt-socket-kitchen.jpg` | [Burned stove socket](https://commons.wikimedia.org/wiki/File:Burned_stove_socket.JPG)                                                                   | katyxr       | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

The smaller copies of the CC BY-SA photos are shared under the same licence as their original.

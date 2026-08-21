import stubby1314 from "@/assets/stubbies/1314.png.asset.json";
import stubby1617 from "@/assets/stubbies/1617.png.asset.json";
import stubby1718a from "@/assets/stubbies/1718-1.jpg.asset.json";
import stubby1718b from "@/assets/stubbies/1718-2.jpg.asset.json";
import stubby1718c from "@/assets/stubbies/1718-3.jpg.asset.json";
import stubby1718d from "@/assets/stubbies/1718-4.jpg.asset.json";
import stubby1718e from "@/assets/stubbies/1718-5.jpg.asset.json";
import stubby1718f from "@/assets/stubbies/1718-6.jpg.asset.json";
import stubby1718g from "@/assets/stubbies/1718-7.jpg.asset.json";
import stubby1718h from "@/assets/stubbies/1718-8.jpg.asset.json";
import adAram from "@/assets/gallery/kerlsbrokes-aram.png.asset.json";
import adAshRichie from "@/assets/gallery/kerlsbrokes-ash-richie.png.asset.json";
import adWeekend from "@/assets/gallery/kerlsbrokes-weekend-battle.png.asset.json";
import fonzTee from "@/assets/gallery/fonz-tshirt.png.asset.json";
import fonzHat from "@/assets/gallery/fonz-hat.png.asset.json";
import fonzBaby from "@/assets/gallery/fonz-baby-top.png.asset.json";

export type GalleryItem = {
  url: string;
  title: string;
  caption: string;
};

/** Stubby holder designs printed for the club, newest season first. */
export const STUBBY_HOLDERS: GalleryItem[] = [
  {
    url: stubby1718a.url,
    title: "The Turd Burglar",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1718b.url,
    title: "The Rusty Trombone",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1718c.url,
    title: "The Amazing Superdick",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1718d.url,
    title: "The \"Strawberry Blonde\"",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1718e.url,
    title: "The Piss Artist",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1718f.url,
    title: "The Massive C**t",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1718g.url,
    title: "The Flashy Git",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1718h.url,
    title: "The Baldy Bastard",
    caption: "2017-18 · Bundalong, 1st March 2019",
  },
  {
    url: stubby1617.url,
    title: "Scouts honour",
    caption: "2016-17 · Frosts, 26th January 2017",
  },
  {
    url: stubby1314.url,
    title: "Mary Draught",
    caption: "2013-14 · Geelong, 16th January 2015",
  },
];

/** Kerlsbrokes shirt award ads from the 2017-18 season. */
export const SHIRT_ADS: GalleryItem[] = [
  {
    url: adAram.url,
    title: "Shirt special — Aram $2",
    caption: "Massive $2 odds on Aram to win the shirt. Expired 4.05.2018.",
  },
  {
    url: adAshRichie.url,
    title: "Head to head — Ash v Richie",
    caption: "$1.95 apiece on who gets the most 17/18 shirt nominations. Expired 16.05.2018.",
  },
  {
    url: adWeekend.url,
    title: "Weekend battle — Hank, Slash, Skip",
    caption: "Who fucks up the most this week. Tie or no fuck up, bet refunded.",
  },
];

/** Fonzarelli, the club greyhound, 2017-18 merch designs. */
export const FONZ_GALLERY: GalleryItem[] = [
  { url: fonzTee.url, title: "The v-neck", caption: "2017-18 Fonzarelli tee design." },
  { url: fonzHat.url, title: "The trucker", caption: "Green and white Fonzarelli cap." },
  { url: fonzBaby.url, title: "The onesie", caption: "Fonzarelli for the next generation." },
];

import { type Entry, parseEntries } from './entry.ts'

/** The first 800 decimals of τ = 6.283…, in hand-chosen groups. */
export const TAU: readonly Entry[] = [
    `2831853071 "Mountain"
     7958647 "Laces"
     6925 "Lightning 69"
     2867 "Dab"
     6655900 "Four"

     5768 "Lightning 57"
     3943 "Triangle (3→9→4→3)"
     3879 "Diagonal road, forward, back"
     8750 "了 backwards, short then very long"
     21164 "Double Z from the bottom, 211"

     19498 "Focus on the 9 (148)"
     891 "Short cliff: how to get from 8 to 1"
     8461 "Long lightning"
     56328 "Space six, starts from the centre"
     1257 "Model spaceship, heading into space"

     24179 "Hanged man"
     972560 "Mountain crochet hook"
     69650 "Rocket that rises, then falls further on"
     684234 "Six (it does start from 6), gadgetron"
     1359 "Stairway to the sky: straight, bump and end"`,

    `64296 17302 65646 13294 1876
     8921 91011 64463 45071 88162
     569622 34900 5682 0540 38770
     422111192 89245 897 90986 076392`,

    `885 76219 51331 86689 225695
     12964 6757 35663 30542 40381
     829129 713384 69206 972209 086532
     96426 78721452 0498 282 547`,

    `44917 4013 21263 117634976 30418
     419256 585 08183 4307 2873
     57851 80720 02266 1061 0976
     4093 3042768 29390 38830 232188`,

    `661145 4073 15191 83906 1843
     7223 4763 865223 586210 2370
     9614 89247 59925 49913 4703
     771505 4497824 558763 66023 89825`,

    `96673 46724 881313 2861 7204
     278 98927 904494 7438 14043
     59721 88740554 10784 34352 58635
     3504769 3496 3693 5338810 264`,

    `001136 254290 52712 1655571 542685
     5155 7921 834 727 435
     744 293688 180244 99068 60293
     099170 742101 584559 37851 78470`,

    `840399 1222425 80439 217280 688363
     19627 25954 95426 19921 0374
     144226 9999999674 59560 99902119 4634
     65632 19263 719`,
].flatMap(parseEntries)

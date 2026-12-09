# Old East Indies — feedback implemented

**Date:** 8 December 2026
**Status:** finished and checked on the development site. It reaches the staging site
(old-east-indies.gaiada.com) with the next deploy.

## Your feedback list

| #   | Feedback                                                           | Status                | What changed                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------ | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | All images full bleed on the canvas                                | Done                  | Images fill their space edge to edge on the home page, the shop page and the product page. There is no frame, mat or shadow around them any more.                                                           |
| 2   | Product page: "About this product" moved up, with "Read more"      | Done                  | The product description now sits near the top, right after the category and before the options and "Add to bag". A long description shows its first few lines and a **Read more** link that opens the rest. |
| 3   | The old bottom section of the product page becomes recommendations | Done                  | The bottom of every product page shows **You may also like**: up to six other products, products from the same category first. A thin line with a little space separates it from the rest of the page.      |
| 4   | Remove the repeated "free delivery above Rp 500.000"               | Done                  | The delivery line on the product page no longer repeats the free-delivery amount. The banner at the top of the site still announces it, once. Wording already saved in the CMS was updated too.             |
| 5   | All product categories, with every option                          | Waiting for your data | The site and the CMS are ready. We need the complete list of categories and options from you.                                                                                                               |
| 6   | All items, with images, quantities and so on                       | Waiting for your data | Every item can be entered by hand or imported from a spreadsheet in the CMS (**Import from a spreadsheet**). Send us the export or spreadsheet when it is ready.                                            |
| 7   | Payment gateway                                                    | Waiting for your keys | Midtrans checkout is built and runs in test mode. Accepting real payments needs your Midtrans production account keys and your go-ahead to switch them on.                                                  |
| 8   | Newsletter pop-up shows only once                                  | Done                  | The pop-up now appears only once per browser. After someone has seen it once, closed or not, it does not come back. Someone who has already signed up never sees it.                                        |

## Other improvements

### Images and file names

- Images on the shop are now served as the **original files from the CMS media library**, under
  their own names. A web address now reads like
  `…/api/x/image/balinese-dancer-photograph-c-1927-close-view.webp`, not a string of numbers.
- The format is the one you uploaded. A WebP stays WebP.
- An earlier import had left a copy of many images with a random code in the name, such as
  `.2jk-k80ad4jae`. Products now point to the copy with the clean name. The coded copies are no
  longer used and can be deleted later.
- The gallery's antique maps and photographs still use smaller copies, so their full-resolution
  files are never downloadable.
- **What this means:** phones now download the full-size image (about 100 KB on average, up to
  about 1.5 MB). The photo information stored inside a file (camera details, and sometimes the
  location) now goes out with it.

### Home page

- **Newest** rails now show the products added most recently. Before, they showed the products
  edited most recently.
- **For shops, hotels and companies:** you can now choose its two pictures in the CMS. If you
  leave them empty, it shows your newest products' pictures as before.

### CMS (admin)

- **Tracking codes:** Site settings now accept the full snippet you paste from Google Tag
  Manager, Meta Pixel and similar tools, one box for the page head and one for the body. The ID
  boxes are gone.
- **Site settings** no longer wraps everything in an extra "Old East Indies" box.
- **Sidebar:** the close button stays solid while the menu scrolls under it. The language switch
  was removed from the sidebar.
- An error message that appeared on admin screens while we develop the site was fixed. Visitors
  never saw it.

## Good to know

- **Best sellers are chosen by hand, not counted from sales.** On a product, tick **Best seller**
  in the right-hand panel and publish. The shop page's Best sellers section lists every published
  product with that tick, newest first. The seven ticked today came from our preview setup. Change
  them as you like.
- **Where home page pictures come from:** a picture you choose in the CMS always comes first.
  Without one:
  - the hero and the "For shops" section show your newest products;
  - the "Shop by" and "Wall decor" cards show the category's cover picture, or else the newest
    product in that category.

## What we need from you

1. The complete list of categories and their options.
2. The full item list with images and stock quantities, as an export or a spreadsheet.
3. Midtrans production keys, and your go-ahead to start taking real payments.

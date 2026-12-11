/**
 * Step-by-step guides for the store team, in plain words. Each step names
 * the exact buttons on screen: when a screen changes, update its guide here.
 */
export const GUIDE_GROUPS = [
  {
    title: 'Your website',
    guides: [
      {
        id: 'slideshow',
        title: 'Change the big photos at the top of the home page',
        to: '/banners',
        steps: [
          'Open Home banners and choose the Slideshow tab.',
          'Click “Add slide”, or Edit next to a slide to change it.',
          'Upload a computer photo (landscape, 1920 × 1080) and, if you like, a phone photo (portrait, 1080 × 1350). The preview shows how both will look.',
          'Type the small line, the big heading and the button text, then pick where the button goes (for example Sarees).',
          'Click “Save changes”. Back on the slide list, use the arrows to change the order. For a sale, set “From” and “Until” dates and the slide turns on and off by itself.',
        ],
      },
      {
        id: 'reel',
        title: 'Add a video (reel) to the home page',
        to: '/reels',
        steps: [
          'Open Reels and click “Add reel”.',
          'Upload the video: vertical (9:16), MP4, up to 60 seconds. Use the original file from your phone for the best quality.',
          'We take a cover photo from the video. To pick your own, upload one under “Cover photo”.',
          'Write the line shown on the video, like “Bridal blush, in motion”.',
          'Tag the products shown in the video (up to 4) so shoppers can buy them. The first one shows on the video card; the arrow moves another to first place.',
          'Optional: paste the link to the same post on Instagram. Click “Add reel”. Back on the list, the arrows change the order.',
        ],
      },
      {
        id: 'lookbook',
        title: 'Change a look in the Lookbook',
        to: '/lookbook',
        steps: [
          'Open Lookbook and click the look you want to change, or “Add look” for a new one.',
          'Upload a portrait photo (1200 × 1600). Every second look has a rounded top, so keep the face in the middle.',
          'Give it a short name, like “Blush Bridal”, and choose what it opens: a category or a product.',
          'Click “Save changes”. Back on the Lookbook page, the arrows change the order. The heading and text at the start are edited at the bottom of that page.',
        ],
      },
      {
        id: 'pages',
        title: 'Change About us, the FAQs or a policy',
        to: '/pages',
        steps: [
          'Open Pages and click the page, for example Returns & exchange.',
          'Change the words. A blank line starts a new paragraph; lines starting with “- ” become bullets.',
          'Words in curly brackets, like {returnDays}, fill themselves in from Settings. Keep the brackets: change the number in Settings instead.',
          'Check the preview, then click “Save changes”. “Last updated” on the policy changes to today.',
        ],
      },
      {
        id: 'category-photo',
        title: 'Change a category photo (the arches on the home page)',
        to: '/categories',
        steps: [
          'Open Categories and click Edit next to the category, for example Sarees.',
          'Under Cover photo, click Replace and upload a portrait photo (1200 × 1700).',
          'Check the preview: the top of the photo is rounded, so keep the face in the middle.',
          'Click “Save changes”. The photo changes on the home page and on the category page.',
        ],
      },
      {
        id: 'contact',
        title: 'Change the phone number, Instagram link or top bar text',
        to: '/settings',
        steps: [
          'Open Settings.',
          'Store details: phone, WhatsApp, email and Instagram. Top bar: the line at the very top of the website.',
          'Click “Save changes”. Every page uses the new details.',
        ],
      },
      {
        id: 'store-rules',
        title: 'Change delivery charges, cash on delivery or the return days',
        to: '/settings?tab=shipping',
        steps: [
          'Open Settings → Delivery & COD for the free-delivery amount, the delivery charge and the largest cash-on-delivery order.',
          'Settings → Returns for how many days customers have to ask for a return, and whether you offer exchanges.',
          'Click “Save changes”. Checkout, the policy pages, FAQs and packing slips all update by themselves.',
        ],
      },
    ],
  },
  {
    title: 'Products',
    guides: [
      {
        id: 'add-product',
        title: 'Add a new product',
        to: '/products',
        steps: [
          'Open Products and click “Add product”.',
          'Under Photos, click “Add photos”. The first one is the main photo (full outfit, front); the second shows when shoppers point at the product. Drag or use the arrows to change the order.',
          'Fill in the name, category and description, then the selling price and MRP (the price before discount).',
          'Under Sizes and stock, type how many pieces you have of each size. Choosing the category fills in the usual sizes.',
          'Add colours and details like fabric and wash care. The preview on the right shows how it will look and where it will appear.',
          'Under “On the website”, choose Live and click “Add and make live”, or leave it as Draft and click “Save draft” to finish later.',
        ],
      },
      {
        id: 'stock',
        title: 'A size sold out, or new stock arrived',
        to: '/products?stock=out',
        steps: [
          'Open Products, pick “Some sizes sold out” or “Some sizes running low” to find them, and open the product.',
          'Under Sizes and stock, change the number for that size (or use + and −), then click “Save changes”. At 0 the size shows as sold out on the website.',
          'Or open Stock alerts: it lists sizes shoppers are waiting for, running low and sold out, and you can type the new stock right there.',
          'When a size someone is waiting for is back, click “Tell” next to it. Each waiting shopper gets a WhatsApp message with a link.',
        ],
      },
    ],
  },
  {
    title: 'Orders and returns',
    guides: [
      {
        id: 'ship',
        title: 'Pack and ship an order',
        to: '/orders',
        steps: [
          'Open Orders. New orders wait under “To confirm”, oldest first.',
          'Check the items and address, then click “Confirm order”. Orders marked “Call first” are big cash-on-delivery orders: call the customer before confirming.',
          'Under “To pack”, tick the orders and click “Print packing slips”. Pack each parcel with its slip, then click “Mark as packed”.',
          'Under “To ship”, click “Hand to courier” and enter the courier name and tracking number.',
          'Each step shows the message the customer gets, so you always know what they were told.',
        ],
      },
      {
        id: 'return',
        title: 'Handle a return or exchange',
        to: '/returns',
        steps: [
          'Open Returns. New requests wait under “To review”. Click one to see the pieces, the reason and whether it is inside the 7-day window.',
          'Click “Approve and book pickup”, or Reject with a short reason the customer will see.',
          'When the courier collects it, click “Mark as picked up”.',
          'When the parcel reaches you, tick the checklist. For a refund: online payments go back automatically; for cash on delivery, send it by UPI and type the UTR. For an exchange, click “Send size …” and enter the tracking number, or “Refund instead” if that size is sold out.',
        ],
      },
      {
        id: 'customer',
        title: 'Look up a customer, or stop cash on delivery for someone',
        to: '/customers',
        steps: [
          'Open Customers and search by name, phone (the last 4 digits are enough) or email.',
          'Open someone to see every order and return, their usual size and what they buy most.',
          'Add a team note for anything the next person should know, like “Prefers a call before delivery”.',
          'If they keep refusing parcels, click “Turn off cash on delivery” and choose why. They can still order and pay online, and “Turn back on” undoes it.',
        ],
      },
      {
        id: 'coupon',
        title: 'Create a discount code',
        to: '/coupons',
        steps: [
          'Open Coupons and click “Add coupon”.',
          'Type the code (like FESTIVE15) and pick the kind: percent off, rupees off or free delivery. Add the minimum order.',
          'Choose who can use it (first order only, once per customer, a total limit) and, for a sale, the From and Until dates.',
          'Check “What it does” on the right, then click “Create coupon”. Untick “Show it in the bag” for a secret code you share on Instagram.',
        ],
      },
    ],
  },
  {
    title: 'Your team',
    guides: [
      {
        id: 'team',
        title: 'Give someone access to this admin, or take it away',
        to: '/team',
        steps: [
          'Open Team (only the owner sees it) and click “Invite someone”.',
          'Type their name and email, and choose what they can do: Staff for packing and support, Manager to run the store day to day. The list on the Team page shows exactly what each can do.',
          'Click “Send invite”. They get an email to set their own password. If it got lost, click “Send again”.',
          'To change what someone can do, pick a new role next to their name. When someone leaves, click “Turn off”: they are signed out everywhere, and their past work stays in the history.',
        ],
      },
    ],
  },
];

/**
 * Friends-only Spark rules. Deployed to pixdisc-golife-default-rtdb.
 * Rooms are not listable; you need the four-letter code.
 * Auth is anonymous. Presence uses onDisconnect on `/presence`.
 */
export const PIXDISC_RTDB_RULES = {
  rules: {
    pixdisc: {
      rooms: {
        $code: {
          ".read":
            "auth != null && (data.child('seats').hasChild(auth.uid) || data.child('meta').child('visibility').val() === 'friends')",
          ".write": false,
          meta: {
            ".write": "auth != null && data.parent().child('meta').child('hostUid').val() === auth.uid",
          },
          seats: {
            $uid: {
              ".write":
                "auth != null && auth.uid === $uid && data.parent().parent().child('meta').exists()",
            },
          },
          presence: {
            $uid: {
              ".write": "auth != null && auth.uid === $uid",
            },
          },
          throws: {
            "$id": {
              ".write":
                "auth != null && data.parent().parent().child('seats').hasChild(auth.uid) && !data.exists() && newData.child('uid').val() === auth.uid",
            },
          },
        },
      },
    },
  },
} as const;

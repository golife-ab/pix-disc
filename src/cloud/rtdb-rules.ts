/**
 * Friends-only Spark rules. Deployed to pixdisc-golife-default-rtdb.
 * Rooms are not listable; you need the four-letter code.
 * Clothes/profile live in Firestore `profiles/{uid}`, not here.
 */
export const PIXDISC_RTDB_RULES = {
  rules: {
    pixdisc: {
      rooms: {
        $code: {
          ".read":
            "auth != null && (!data.exists() || data.child('seats').hasChild(auth.uid) || data.child('meta').child('visibility').val() === 'friends')",
          ".write":
            "auth != null && ((!data.exists() && newData.child('meta').child('hostUid').val() === auth.uid && newData.child('meta').child('visibility').val() === 'friends') || data.child('meta').child('hostUid').val() === auth.uid)",
          seats: {
            $uid: {
              ".write": "auth != null && auth.uid === $uid",
            },
          },
          presence: {
            $uid: {
              ".write": "auth != null && auth.uid === $uid",
            },
          },
          shopPresence: {
            $uid: {
              ".write": "auth != null && auth.uid === $uid",
            },
          },
          clubPresence: {
            $uid: {
              ".write": "auth != null && auth.uid === $uid",
            },
          },
          throws: {
            $id: {
              ".write":
                "auth != null && data.parent().parent().child('seats').hasChild(auth.uid) && !data.exists() && newData.child('uid').val() === auth.uid",
            },
          },
          round: {
            ".write":
              "auth != null && data.parent().child('seats').hasChild(auth.uid) && newData.hasChild('holeIndex') && newData.hasChild('updatedBy') && newData.child('updatedBy').val() === auth.uid && newData.child('holeIndex').isNumber() && (!data.exists() || newData.child('holeIndex').val() >= data.child('holeIndex').val())",
          },
        },
      },
    },
  },
} as const;

{
  "format": "solidcraft/74",
  "name": "Untitled",
  "units": "mm",
  "params": [
    {
      "name": "thickness",
      "expr": "6 mm",
      "unit": "mm",
      "model": false
    }
  ],
  "features": [
    {
      "id": 1,
      "name": "Plate outline",
      "suppressed": false,
      "type": "sketch",
      "plane": {
        "type": "origin",
        "name": "XY"
      },
      "sketch": {
        "points": [
          {
            "id": "origin",
            "pos": [0.0, 0.0],
            "fixed": true
          },
          {
            "id": "p1",
            "pos": [0.0, 0.0],
            "fixed": false
          },
          {
            "id": "p2",
            "pos": [80.0, 0.0],
            "fixed": false
          },
          {
            "id": "p3",
            "pos": [80.0, 40.0],
            "fixed": false
          },
          {
            "id": "p4",
            "pos": [0.0, 40.0],
            "fixed": false
          }
        ],
        "curves": [
          {
            "id": "l1",
            "type": "line",
            "a": 1,
            "b": 2,
            "construction": false
          },
          {
            "id": "l2",
            "type": "line",
            "a": 2,
            "b": 3,
            "construction": false
          },
          {
            "id": "l3",
            "type": "line",
            "a": 3,
            "b": 4,
            "construction": false
          },
          {
            "id": "l4",
            "type": "line",
            "a": 4,
            "b": 1,
            "construction": false
          }
        ],
        "constraints": [
          {
            "id": "k1",
            "type": "horizontal",
            "l": 0
          },
          {
            "id": "k2",
            "type": "horizontal",
            "l": 2
          },
          {
            "id": "k3",
            "type": "vertical",
            "l": 1
          },
          {
            "id": "k4",
            "type": "vertical",
            "l": 3
          },
          {
            "id": "k5",
            "type": "coincident",
            "p": 0,
            "q": 1
          }
        ],
        "counters": {
          "k": 5,
          "l": 4,
          "p": 4
        }
      }
    },
    {
      "id": 2,
      "name": "Extrude1",
      "suppressed": false,
      "body_names": [
        "Mounting plate"
      ],
      "param_names": [
        "d1"
      ],
      "type": "extrude",
      "sketch": 1,
      "profiles": {
        "type": "all"
      },
      "extent": {
        "distance": "thickness",
        "convention": "total_distance",
        "direction": "positive"
      },
      "operation": "new_body"
    },
    {
      "id": 3,
      "name": "Hole centres",
      "suppressed": false,
      "type": "sketch",
      "plane": {
        "type": "origin",
        "name": "XY"
      },
      "sketch": {
        "points": [
          {
            "id": "origin",
            "pos": [0.0, 0.0],
            "fixed": true
          },
          {
            "id": "c1.center",
            "pos": [20.0, 20.0],
            "fixed": false
          },
          {
            "id": "c2.center",
            "pos": [60.0, 20.0],
            "fixed": false
          }
        ],
        "curves": [
          {
            "id": "c1",
            "type": "circle",
            "c": 1,
            "r": 3.0,
            "construction": false
          },
          {
            "id": "c2",
            "type": "circle",
            "c": 2,
            "r": 3.0,
            "construction": false
          }
        ],
        "constraints": [],
        "counters": {
          "c": 2
        }
      }
    },
    {
      "id": 4,
      "name": "Extrude2",
      "suppressed": false,
      "param_names": [
        "d2"
      ],
      "type": "extrude",
      "sketch": 3,
      "profiles": {
        "type": "all"
      },
      "extent": {
        "distance": "thickness",
        "convention": "total_distance",
        "direction": "positive"
      },
      "operation": "cut"
    }
  ],
  "next_id": 5,
  "next_component_color_index": 0
}
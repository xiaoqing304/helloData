
export function explorePathOptions(data: {}) {
  return {
    title: {
      text: ''
    },
    // dataZoom: [{
    //   type: 'inside'
    // }],
    tooltip: {
      trigger: 'item',
      triggerOn: 'mousemove'
    },
    series: data['result'].filter(i => i.links).map(i => {
      return {
        type: 'sankey',
        data: i.data.map(i => {
          if (i.name) {
            const match = i.name.match(/(\d+)#__OUT__/)
            if (match && match[1]) {
              i.depth = +match[1]
            }
          }
          return i
        }),
        links: i.links,
        focusNodeAdjacency: 'allEdges',
        itemStyle: {
          borderWidth: 1,
          borderColor: '#aaa'
        },
        lineStyle: {
          color: 'source',
          curveness: 0.5
        }
      }
    })
  }
}

export function pathChartHeight(data) {
  try {
    const pathData = data.result[0]
    const leaf = []
    pathData.data.forEach(i => {
      let r = ''
      for (let j = 0; j < pathData.links.length; j++) {
        const pathDatum = pathData.links[j];
        if (pathDatum.source === i.name) {
          r = ''
          return
        } else {
          r = i.name
        }
      }
      if (r) {
        leaf.push(r)
      }
    })
    const l = Array.from(new Set(leaf)).length * 14
    return l < 400 ? 400 : l
  } catch (e) {
    return 400
  }
}






export const getMobileColStyle = () => {
  const maxHeight: string = (document.body.offsetHeight * .55 | 0) + 'px'
  return [
    {flex: 3, height: '380px', 'min-width': 'auto', 'max-height': maxHeight},
    {flex: 7, height: '380px', 'max-height': maxHeight}
  ]
}

// Utils function related to adding custom style to DOM element in order to represent Span visually in a text

import type { Span } from "~/types/span"

/**
 * style constant to change between clasic and new span style
 **/
const SPAN_STYLE = {
 classic: {
    bg:   ['h-[16px]', 'top-[-2px]'],
    bgEnd:['pr-4'],
    bgEndWidth: null,
    tag:  ['absolute','inline-block', 'flex', 'py-1', 'top-[-18px]','text-[0.75rem]', 'leading-[0.8]','left-0'],
    word: ['z-0'],
    colors: null,          // null -> use the span palette
    underline: false,
  },
  new: {
    bg:   ['h-[25px]', 'top-[-5px]', 'z-[-2]'],
    bgEnd:['mr-4'],
    bgEndWidth: 'calc(100% + 1px)',
    tag:  ['absolute', 'py-1', 'top-[-23px]', 'h-[18px]','text-[10px]',],
    word: ['z-0'],
    colors: { background: '#EDEDED', border: '#A6A6A6' },
    underline: true,
  },
  enclosed: {
    bg: ['h-[21px]','top-[-3px]', 'z-[-1]' ],
    bgEndWidth: 'calc(100%)',
    tag: ['relative', 'inline-block', 'align-top','top-[4px]', 'h-[13px]', 'mx-1', 'text-[8px]','leading-[8px]',],
    colors: { background: '#FFFFFF', border: '#A6A6A6' },
  }
} as const

// Tags appended to the DOM but not positioned yet, see `scheduleOverlapPass`
const pendingTags = new Set<HTMLDivElement>()
let overlapPassScheduled = false

// Spans whose underline must be split between their plugin values, see `scheduleUnderlineSplit`
const pendingUnderlines = new Map<Span, string[]>()
// Horizontal room left between two underline segments
const UNDERLINE_GAP = 8
const UNDERLINE_PADDING = 5

/**
  * @brief Tell whether `span` is strictly enclosed in one of the spans of `spanArray`
  *
  * @param span The span being drawn
  * @param spanArray The spans currently living in the transcription, a deleted span must already
  * be gone from it (see `removeSpan`) otherwise it still encloses its former children
  *
  * @return true when another span covers `span` and is strictly wider on at least one side
  **/
export function isSpanContained(span: Span,spanArray: ComputedRef<Span[]>){
  return [spanArray.value.find(s =>{
      return Number(s.id) !== Number(span.id) &&
          span.nodes.every(node => [...(node as HTMLElement).children].some(child => child.localName === `bg${s.id}`)) &&
          (( unixToTimestamp(s.tcin) <= unixToTimestamp(span.tcin) &&
           unixToTimestamp(s.tcout) > unixToTimestamp(span.tcout) ) ||
          (unixToTimestamp(s.tcin) < unixToTimestamp(span.tcin) &&
           unixToTimestamp(s.tcout) >= unixToTimestamp(span.tcout) ))
  }) ?? null]
}

/**
  * @brief Collect every span enclosed in the given `span`, by looking at the background elements
  * (`bg<spanId>`, see {@link styleNode}) drawn inside its own nodes.
  *
  * @param span The span whose nodes are inspected
  *
  * @return The ids of the spans drawn inside some but not all of `span` nodes, without `span` itself, each one listed only once
  **/
export function isSpanContainingSpans(span: Span,): number[] {
  // number of `span` nodes in which each other span has a background element
  const nodeCountBySpanId = new Map<number, number>()

  for (const node of span.nodes) {
    for (const child of (node as HTMLElement).children) {
      const enclosedSpanId = child.localName.match(/^bg(\d+)$/)?.[1]
      if (enclosedSpanId && Number(enclosedSpanId) !== Number(span.id)) {
        const id = Number(enclosedSpanId)
        nodeCountBySpanId.set(id, (nodeCountBySpanId.get(id) ?? 0) + 1)
      }
    }
  }

  // a span present in every node covers `span` instead of being enclosed in it
  const enclosedSpanIds: number[] = []
  for (const [id, count] of nodeCountBySpanId) {
    if (count < span.nodes.length) enclosedSpanIds.push(id)
  }

  return enclosedSpanIds
}

function handleSpanUnderline(span:Span,colors: string[], nodeIndex){
    const subWrapper = document.createElement(`sub${span.id}`)
    subWrapper.classList.add('absolute','h-[3px]','top-[22px]','left-0', 'w-full', 'max-w-full','bg-clip-border', 'px-2', 'inline-block' )
    if(nodeIndex == span.nodes.length-1) scheduleUnderlineSplit(span, colors)
  return subWrapper
  }

/**
 * @brief Function that style a node of a span, adding background, border and tag elements.
 *
 * Custom styles are added depending `span style` and the node's position in the span (head, middle, tail).
**/
export function styleNode(
  element: HTMLDivElement,
  span: Span,
  isMulti: boolean,
  nodeIndex: number,
  {spanBorderColor, spanBackgroundColor, underlineColors = []}: {spanBorderColor: string, spanBackgroundColor: string, underlineColors?: string[]},
  style_variant: SpanUi = SpanUi.CLASSIC,
  isVerifiable: boolean,
  plugin: PluginAutocompleteValueDto[] | null,
  contextMenuCallback: ()=>void,
  enclosed: boolean = false
) {

    if (span?.type == 'segment') return
    const  style = SPAN_STYLE[enclosed && style_variant == SpanUi.NEW ? 'enclosed' : style_variant]

    const isEnclosedAndNew =  enclosed && style_variant == SpanUi.NEW
    const lastIndex = span.nodes.length-1
    // node index in which the span tag should be added.
    const tagIndex = isEnclosedAndNew ? lastIndex : 0

    const spanId = span.id
    const color = spanBackgroundColor
    const borderColor = spanBorderColor
    const bgElement = document.createElement(`bg${spanId}`)
    bgElement.classList.add('absolute', 'min-w-full', 'left-0', 'py-2','pointer-events-none', ...style.bg )

    let subWrapper : HTMLDivElement | null = null

    if(style.underline) subWrapper = handleSpanUnderline(span, underlineColors, nodeIndex)

    // add context menu listener to the word element
    element.addEventListener('contextmenu', (event)=>{
      contextMenuCallback(event,isVerifiable,span)
      })
    bgElement.style.backgroundColor = style.colors?.background ?? spanBackgroundColor
    bgElement.style.borderColor = style.colors?.border ?? spanBorderColor
    bgElement.classList.add('border-y-1')
    element.classList.add('relative', 'z-0', 'select-text', 'bg-[none]')

    if (nodeIndex == tagIndex) styleHeadNode(element,color,borderColor,span,isMulti, plugin ,style_variant,isVerifiable,contextMenuCallback, enclosed)

    // style for the last node
    if(nodeIndex == span.nodes.length-1) {
      bgElement.classList.add('border-r-1','mr-4','rounded-r-sm')
      // increaase a bit the size
      bgElement.style.width = style.bgEndWidth ?? 'calc(100% + 2px)'
      if(enclosed) element.style.zIndex = '1'
      subWrapper?.classList.add('pr-[2px]')
    }

    // style for the first node
    if(nodeIndex == 0) {
      bgElement.classList.add('border-l-1', 'rounded-l-sm')
      subWrapper?.classList.add('pl-1')
    }
    // Apply radius on every corner for 1 word span
    if(span.nodes.length == 1) bgElement.classList.add("rounded-sm")

    addBgToSpanNode(element,bgElement,subWrapper)
}

function addBgToSpanNode(element:HTMLElement,bgElement:HTMLElement, subElement?: HTMLElement | null){
    element.appendChild(bgElement)
    if(subElement) element.appendChild(subElement)
}

function getSpanTagTextContent(plugins: PluginAutocompleteValueDto[], isMulti: boolean){
  return (isMulti ? resolveSpanTypeTag( plugins.sort((a,b)=>a.id-b.id)?.[0]?.label,plugins?.[0]?.tag_label) : ( plugins?.[0]?.tag_label ? plugins?.[0]?.tag_label : plugins?.[0]?.label ) ) ?? "Span"
}
/**
  * @brief Function that style the head node of a span, adding a tag above it that contain some dedicated event listeners
  *
  * Function only called by `styleNode`, therefore don't need to be exported
  **/
function styleHeadNode(element: HTMLDivElement,  color:string, borderColor: string, span: Span, isMulti:boolean, plugins: PluginAutocompleteValueDTO[], variant = "classic", isVerifiable: boolean,contextMenuCallback:void, enclosed: boolean) {

  const style = SPAN_STYLE[enclosed && variant == SpanUi.NEW ? 'enclosed': variant]

  const spanId = span.id
  const tag = document.createElement('tag')
  // Dans le cas du multi on force l'utilisation du tag (config ou généré), sinon on priorise un tag_label de la config, puis en fallback le label entier.
  const tag_label = getSpanTagTextContent(plugins, isMulti)
  tag.innerText = tag_label || plugins?.map(spanPlugin=>spanPlugin.label).join(', ') || ''
  // position, display and vertical padding are variant specific, see `SPAN_STYLE`
  tag.classList.add( 'px-2','h-[18px]', 'font-bold', 'items-center',  'cursor-pointer',  'truncate' , 'w-max','max-w-[80px]','border-2', 'rounded', 'text-text')
  tag.style.left= '0px'
  tag.draggable = true
  tag.style.backgroundColor = color
  tag.style.borderColor = borderColor
  tag.setAttribute('spanId',spanId)
  tag.style.zIndex= '50'

  let multiTag
  if(plugins?.length > 1 && isMulti ){
    multiTag = document.createElement(`multiTag${spanId}`)
    multiTag.classList.add( enclosed ? 'h-[14px]':'h-[18px]' , enclosed ? 'text-[8px]/[8px]' :'text-[10px]','cursor-pointer', 'items-center','rounded-sm','text-grey-700','font-bold','border', 'border-2', 'border-grey-250', 'bg-grey-50', 'px-xs' )
    multiTag.innerText = `+${plugins.length - 1}`
  }

  //  Pastille verte/jaune
  if (isVerifiable) {
    const dot = document.createElement('span')
    const isVerified = span.verified
    dot.style.display = 'inline-block'
    dot.style.width = '8px'
    dot.style.height = '8px'
    dot.style.marginRight = '2px'
    dot.style.borderRadius = '50%'
    dot.style.flexShrink = '0'
    dot.style.backgroundColor = '#FCDB00'
    dot.style.border ='1px solid black'
    if(!isVerified){
      tag.prepend(dot)
    }
  }

  const spanHeaderWrapper = document.createElement(`tagwrapper${spanId}`)
  spanHeaderWrapper.classList.add('flex','flex-row', 'items-center', ...style.tag)

  spanHeaderWrapper.appendChild(tag)
  if(multiTag) spanHeaderWrapper.appendChild(multiTag)

  element.appendChild(spanHeaderWrapper)
  spanHeaderWrapper.addEventListener('dragstart',event=> {
    event.dataTransfer.setData('span',spanId)
  })
  spanHeaderWrapper.addEventListener('contextmenu', (event: MouseEvent) => {
    contextMenuCallback(event,isVerifiable,span)
      tag.dispatchEvent(new CustomEvent("hidePopover",  {detail: {event}} ))
  })
  if(variant == SpanUi.NEW){
    spanHeaderWrapper.addEventListener('mouseenter', (event:MouseEvent)=>{
      tag.dispatchEvent(new CustomEvent("showPopover", {detail: {event,span}} ))
    })
    spanHeaderWrapper.addEventListener('mouseleave', (event:MouseEvent,)=>{
      tag.dispatchEvent(new CustomEvent("hidePopover",  {detail: {event}} ))
    })
  }
  // check for overlap of the current span which is being applied
  if(variant == SpanUi.CLASSIC) scheduleOverlapPass(tag.parentElement)

  // the tags of the spans starting on the same node, wherever they were pushed to
  Array.from(element.children).filter(child => child.localName.startsWith('tagwrapper')).forEach(wrapper => pendingTags.add(wrapper as HTMLDivElement))
  // add the overlaping tag of the neighbour nodes to the overlap check
  const {left,top,height} = tag.getBoundingClientRect()
  document.elementsFromPoint(left + 4, top + height / 2).filter((n:Element)=> n.localName == 'tag').forEach((tag )=>pendingTags.add(tag.parentElement as HTMLDivElement))

}

  /**
    * Queue `tag` for the next overlap resolution pass
    *
    * @description Measuring a tag right after appending it forces a synchronous layout.
    * Applying spans in a row (see {appendAllSpansToDOM}) therefore alternated a write and a
    * read on every single span, and each read reflowed the whole transcription. Batching the
    * measures in a microtask lets all the spans be inserted first and measured afterwards,
    * still before the next paint.
    *
    * @param tag The freshly appended tag to position
    *
    * @return void
    **/
  function scheduleOverlapPass(tag: HTMLDivElement){
    pendingTags.add(tag)
    if(overlapPassScheduled) return
    overlapPassScheduled = true
    queueMicrotask(runOverlapPass)
  }

  /**
    * Position every tag queued by {scheduleOverlapPass} so that it does not overlap its neighbours
    *
    * @return void
    **/
  function runOverlapPass(){
    overlapPassScheduled = false
    const tags = [...pendingTags].filter(tag => tag.isConnected)
    pendingTags.clear()


    // Read phase: all the rects are measured before any write, so the whole batch costs a single layout
    // Oldest span first (span ids grow with creation), so that only the most recent tag moves when two of them collide
    const measures = tags.map(tag => ({
      tag,
      coord: tag.getBoundingClientRect(),
    })).sort((a, b) => tagSpanId(a.tag) - tagSpanId(b.tag))

    // Write phase: each tag only avoids the tags already placed before it
    measures.forEach((measure, index) => {
      const tag = measure.tag
      const placed = measures.slice(0, index)

      if(placed.some(m => startsInside(measure.coord, m.coord))){
        avoidOverlap(tag,placed.map(m=>m.tag))
        measure.coord = tag.getBoundingClientRect()
      }

      const overlapingEndTags = placed.filter(m=>{
        const left = m.coord.left
        const right = m.coord.right
        const top = m.coord.top
        const bottom = m.coord.bottom
        return measure.coord.right <= right && measure.coord.right >= left && measure.coord.top <= bottom && measure.coord.top >= top
    })
      if(overlapingEndTags.length >0 ){
        const endTag = overlapingEndTags[0]
        avoidOverlap(endTag.tag,measures.slice(0, index + 1).filter(m => m != endTag).map(m=>m.tag))
        endTag.coord = endTag.tag.getBoundingClientRect()
      }
    })
  }

  /**
    * Tell whether the left edge of `coord` lies inside `other`, on the same line
    *
    * @param coord Rect of the tag being placed
    * @param other Rect of a tag already placed
    *
    * @return true when the tag starts over `other`, a tag starting exactly at `other` right edge just touches it
    **/
  function startsInside(coord: DOMRect, other: DOMRect): boolean {
    return coord.x >= other.left && coord.x < other.right && coord.y >= other.top && coord.y <= other.bottom
  }

  /**
    * Id of the span owning the given tag wrapper (see {styleHeadNode})
    *
    * @param wrapper The `tagwrapper<spanId>` element
    *
    * @return The span id, read from the `spanId` attribute of the inner tag
    **/
  function tagSpanId(wrapper: HTMLElement): number {
    return Number(wrapper.querySelector('tag')?.getAttribute('spanId'))
  }

  /**
    * Move the given `tag` element to the right until there is no more overlaping with any of the element in `avoidingTags` Array
    *
    * @description Collisions are computed from the tags rects, not hit tested with `elementsFromPoint`:
    * a hit test finds nothing outside the viewport, so tags drawn below the fold on page load were left stacked
    *
    * @param movingTag The tag which will be moved horizontally
    * @param avoidingTags Array of tags which will be avoided
    *
    * @return void
    **/
  function avoidOverlap(movingTag: HTMLDivElement, avoidingTags: HTMLDivElement[]){
    if(!movingTag || !avoidingTags) throw new Error('function avoidOverlap missing parameters')
    const findBlockingTag = () => {
      const coord = movingTag.getBoundingClientRect()
      return avoidingTags.find(other => startsInside(coord, other.getBoundingClientRect()))
    }
    let debugCounter = 0
    let otherTag = findBlockingTag()
    while(otherTag && debugCounter <10){
        movingTag.classList.remove('left-0')
        const tagParent = movingTag.parentElement!.getBoundingClientRect()
        movingTag.style.left = `${ (otherTag.getBoundingClientRect().right - tagParent.left ) }px`
        otherTag = findBlockingTag()
        debugCounter++

      if(debugCounter == 10 ) console.error('trop de call')
    }
  }

  /**
    * Queue `span` for the next underline split pass
    *
    * @description Same logic a scheduleOverlapPass, but for the underline of a span
    *
    * @param span The span whose underline is split
    * @param colors One color per segment
    *
    * @return void
    **/
  function scheduleUnderlineSplit(span: Span, colors: string[]){
    if(pendingUnderlines.size == 0) queueMicrotask(runUnderlineSplitPass)
    pendingUnderlines.set(span, colors)
  }

  /**
    * Draw the underline for all multi-type span registered
    *
    * @description First compute the total length of the span,
    * then create a single gradient that correspond to the whole underline.
    * Then, each node get the part of the gradient regarding its position.
    *
    * @return void
    **/
  function runUnderlineSplitPass(){
    const spans = [...pendingUnderlines]
    pendingUnderlines.clear()

    // measure total span width
    const measures = spans.map(([span, colors]) => {
      const subs = span.nodes
        .map((node: HTMLElement) => node.querySelector<HTMLElement>(`sub${span.id}`))
        .filter((sub): sub is HTMLElement => !!sub?.isConnected)
      return { colors, subs, widths: subs.map(sub => sub.offsetWidth) }
    })

    // Building a linear gradient that alternate between plugin colors and transparent gaps, then applying it to each node with a horizontal offset
    for (const { colors, subs, widths } of measures) {
      const total = widths.reduce((sum, width) => sum + width, 0)

      // for smaller underlines, use smallers values for gap and padding => better visibility of multi-typing
      const maximum_padding = total / (colors.length - 1) < 50 ? 2 : UNDERLINE_PADDING
      const maximum_gap = total / (colors.length - 1) < 50 ? 4 : UNDERLINE_GAP

      const segment = ( (total - maximum_gap  * (colors.length - 1) - (2 * maximum_padding)) / colors.length )
      const stops = colors.map((color, index) => {
        const start = index * (segment + maximum_gap)
        let resultString = ''
        if (index == 0 ) resultString = `transparent ${start}px ${start + maximum_padding}px, `
        resultString = resultString + `${color} ${start + maximum_padding }px ${start + segment + maximum_padding}px, transparent ${start + segment + maximum_padding }px ${start + segment + maximum_gap + maximum_padding}px`
        return  resultString
      })
      const gradient = `linear-gradient(to right, ${stops.join(', ')})`

      let offset = 0
      subs.forEach((sub, index) => {
        sub.style.backgroundImage = gradient
        sub.style.backgroundSize = `${total}px 100%`
        sub.style.backgroundPosition = `-${offset}px 0`
        sub.style.backgroundRepeat = 'no-repeat'
        offset += widths[index]
      })
    }
  }

export function eraseSpanFromDOM(span){
    // check for tag (first or last node) and delete it
    let tag = span.nodes[0]?.querySelector(`tagwrapper${span.id}`)
    if(!tag) tag = span.nodes[span.nodes.length-1]?.querySelector(`tagwrapper${span.id}`)
    if( tag ) tag.remove()

    if(span.nodes){
      span.nodes.forEach((node: HTMLDivElement)=>{
        node.style.backgroundColor = null
        node.querySelectorAll('border').forEach(border=>border.remove())
        node.querySelectorAll(`bg${span.id}`).forEach(border=>border.remove())
        node.querySelectorAll(`sub${span.id}`).forEach(sub=>sub.remove())
        node.querySelectorAll('pinWrapper').forEach(pin=>pin.remove())
      })
    }
}

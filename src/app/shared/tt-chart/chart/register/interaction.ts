import {registerInteraction} from '@antv/g2';
import {CustomLegendHighlight} from "../interaction/customLegendHighlight";
import {CustomLegendFilter} from "../interaction/customLegendFilter";
import {HighlightGroup} from "../interaction/HighlightGroup";
import {SelectPathElements} from "../interaction/SelectPathElements";
import {YSliderInteraction} from "../interaction/YSlider/interaction";

registerInteraction('custom-legend-highlight', CustomLegendHighlight);
registerInteraction('custom-legend-filter', CustomLegendFilter);
registerInteraction('custom-group-highlight', HighlightGroup);
registerInteraction('custom-select-path-elements', SelectPathElements);
registerInteraction('custom-y-slider', YSliderInteraction);

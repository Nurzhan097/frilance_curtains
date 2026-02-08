import React, { forwardRef } from 'react';
import GoogleAdapter from './adapters/GoogleAdapter';

const BaseMap = forwardRef((props, ref) => {
  // Просто пробрасываем ref и props
  return <GoogleAdapter ref={ref} {...props} />;
});

export default BaseMap;
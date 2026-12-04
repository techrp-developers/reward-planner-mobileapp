// react-native-svg-transformer turns .svg files into components at build time;
// Jest gets a plain host component instead.
const React = require('react');
const SvgMock = (props) => React.createElement('SvgMock', props);
module.exports = SvgMock;
module.exports.default = SvgMock;

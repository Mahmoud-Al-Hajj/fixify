import { expect, jest, test } from '@jest/globals';
import { RefreshControl as NativeRefreshControl, Text } from 'react-native';

import { RefreshControl } from './RefreshControl';

// On Android, ScrollView clones its refreshControl with the native scroll view
// (the screen's content) as children and its layout style. Dropping either
// blanked every pulled screen (2026-11-17, docs/decisions.md "Primitives").
test('passes the children and style ScrollView gives it on to the native control', () => {
  const content = <Text>Screen content</Text>;
  const style = { flex: 1 };
  const element = RefreshControl({
    refreshing: false,
    onRefresh: jest.fn(),
    children: content,
    style,
  });

  expect(element.type).toBe(NativeRefreshControl);
  expect(element.props.children).toBe(content);
  expect(element.props.style).toBe(style);
});

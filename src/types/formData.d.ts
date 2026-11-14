// React Native's fetch sends { uri, name, type } as a file part
// (react-native/Libraries/Network/FormData.js:82-103). The DOM lib in the
// tsconfig only knows string and Blob values, so the shape is declared here.
interface FormData {
  append(name: string, value: { uri: string; name: string; type: string }): void;
}

(function(global, factory) {
	typeof exports === "object" && typeof module !== "undefined" ? factory(exports) : typeof define === "function" && define.amd ? define(["exports"], factory) : (global = typeof globalThis !== "undefined" ? globalThis : global || self, factory(global.JsFusion = {}));
})(this, function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// src/logger.ts
	console.warn(`You are running JsFusion in development mode.`);
	var Logger = console;
	// src/observable-attributes.ts
	/**
	* Class that administers the observable attributes by the framework
	*/
	var ObservableAttributes = class {
		constructor() {
			this.attributes = {};
		}
		registerAttributeHandler(attributeName, handler) {
			if (this.attributes[attributeName]) {
				Logger.error(`Initialization Error: Callback for attribute ${attributeName} already registered. You can only register one callback per attribute type. Try registering another attribute!`);
				throw "Attribute callback initialization error.";
			}
			this.attributes[attributeName] = handler;
		}
	};
	// src/handlers/abstract-handler.ts
	var AbstractHandler = class {
		constructor(parent) {
			this.runtime = parent;
		}
		handleAttribute(attribute, element) {}
	};
	// src/helpers/parse-attribute.ts
	/**
	* Returns the result of JSON parse or an array of strings representing the different words in an attribute
	*/
	var parseAttribute = (element, attribute, propStyle = false) => {
		const origAttr = element.getAttribute(attribute);
		const attrValue = origAttr ? origAttr.trim() : "";
		Logger.log(`Parsing attribute ${attribute} for value "${attrValue}"`);
		try {
			return JSON.parse(attrValue);
		} catch (e) {
			return propStyle ? attrValue.split(",") : attrValue.split(" ");
		}
	};
	// src/helpers/get-component-names-from-parsed-attribute.ts
	/**
	* Gets a parsed attribute and returns a list of component names, given that the attribute value comes
	* from data-component.
	*
	* Throws an error if the information parsed is not valid
	*/
	var getComponentNamesFromParsedAttribute = (parsedAttribute) => {
		if (!Array.isArray(parsedAttribute)) {
			Logger.error("Invalid data when trying to parse data-component attribute", parsedAttribute);
			throw "Syntax error data-component.";
		}
		parsedAttribute.forEach((word) => {
			if (typeof word !== "string") {
				Logger.error("Invalid data when trying to parse data-component attribute", parsedAttribute);
				throw "Syntax error data-component.";
			}
		});
		return parsedAttribute;
	};
	// src/handlers/component-handler.ts
	var ComponentHandler = class extends AbstractHandler {
		handleAttribute(attribute, element) {
			getComponentNamesFromParsedAttribute(parseAttribute(element, attribute)).forEach((component) => {
				this.runtime.registerComponentElement(component, element);
			});
		}
	};
	// src/helpers/get-components-from-element.ts
	var getComponentsFromElement = (element, componentRegistry) => {
		const localRegistry = [];
		componentRegistry.forEach((compRecord) => {
			if (compRecord.node === element) localRegistry.push({
				name: compRecord.name,
				component: compRecord.component,
				node: element
			});
		});
		return localRegistry;
	};
	// src/helpers/is-deferred-prop-type.ts
	var isDeferredPropType = (propValue) => {
		return propValue !== null && typeof propValue === "object" && typeof propValue["#parentProp"] === "string";
	};
	// src/helpers/is-valid-prop-type.ts
	var isValidPropType = (propType, propValue) => {
		return propType.type === String && typeof propValue === "string" || propType.type === Boolean && typeof propValue === "boolean" || propType.type === Number && typeof propValue === "number" || propType.type === Array && Array.isArray(propValue) || propType.type === Object && propValue instanceof Object && !Array.isArray(propValue) || isDeferredPropType(propValue);
	};
	// src/helpers/get-prop-parsing-regex.ts
	var getPropParsingRegex = () => {
		return /^((.+)\.)?(.+):\s*(#parentProp\.)?(.+),?$/;
	};
	// src/helpers/get-props-from-parsed-attribute.ts
	var getPropsFromParsedAttribute = (parsedAttribute, componentNames) => {
		if (typeof parsedAttribute === "object" && !Array.isArray(parsedAttribute)) {
			if (componentNames.length === 1) {
				if (Object.keys(parsedAttribute).indexOf(componentNames[0]) === -1 || !(typeof parsedAttribute[componentNames[0]] === "object" && !Array.isArray(parsedAttribute[componentNames[0]])) || isDeferredPropType(parsedAttribute[componentNames[0]])) return { [componentNames[0]]: parsedAttribute };
			}
			if (componentNames.length > 1) Object.keys(parsedAttribute).forEach((propKey) => {
				if (componentNames.indexOf(propKey) === -1) {
					Logger.error("Error: Prop attributes must be declared in the same element that defines the component. Elements with multiple components must have props defined for each of its components.");
					throw "data-props attribute doesn't belong to a component element.";
				}
			});
			return parsedAttribute;
		}
		if (!Array.isArray(parsedAttribute)) {
			Logger.error("Invalid data when trying to parse data-props attribute", parsedAttribute);
			throw "Syntax error data-props.";
		}
		const props = {};
		parsedAttribute.forEach((word) => {
			if (typeof word !== "string") {
				Logger.error("Invalid data when trying to parse data-prop attribute", parsedAttribute);
				throw "Syntax error data-prop.";
			}
			const matches = word.trim().match(getPropParsingRegex());
			if (matches === null) {
				Logger.error("Invalid syntax when trying to parse a data-prop strategy", word);
				throw "Syntax error data-prop.";
			}
			let componentName = null;
			if (typeof matches[2] === "undefined") {
				if (componentNames.length > 1) {
					Logger.error("Error: Elements with multiple components must have props defined for each of its components.");
					throw "data-props attribute doesn't belong to a component element.";
				}
				componentName = componentNames[0];
			} else {
				if (componentNames.indexOf(matches[2]) === -1) {
					Logger.error("Error: Elements with multiple components must have props defined for each of its components.");
					throw "data-props attribute doesn't belong to a component element.";
				}
				componentName = matches[2];
			}
			const propName = matches[3];
			const isDeferred = typeof matches[4] !== "undefined";
			const strValue = matches[5];
			if (!props[componentName]) props[componentName] = {};
			props[componentName][propName] = getParsedPropValue(strValue, isDeferred);
		});
		return props;
	};
	var getParsedPropValue = (strValue, isDeferred) => {
		if (isDeferred) return { "#parentProp": strValue };
		let parsedProp;
		try {
			parsedProp = JSON.parse(strValue);
		} catch (e) {
			parsedProp = String(strValue);
		}
		return parsedProp;
	};
	// src/handlers/props-handler.ts
	var PropsHandler = class extends AbstractHandler {
		handleAttribute(attribute, element) {
			if (!element.hasAttribute("data-component")) {
				Logger.error("Error: Prop attributes must be declared in the same element that defines the component.");
				throw "data-props attribute doesn't belong to a component element";
			}
			const componentNames = getComponentNamesFromParsedAttribute(parseAttribute(element, "data-component"));
			const componentProps = getPropsFromParsedAttribute(parseAttribute(element, attribute, true), componentNames);
			getComponentsFromElement(element, this.runtime.componentRegistry).forEach((compRecord) => {
				const compProps = componentProps[compRecord.name];
				Object.keys(compProps).forEach((propName) => {
					const propType = compRecord.component.propTypes[propName];
					if (typeof propType === "undefined") return;
					if (isValidPropType(propType, compProps[propName])) compRecord.component.createProp(propName, compProps[propName]);
					else {
						Logger.error(`Invalid prop type for ${propName}.`, propType, compProps[propName]);
						throw "Invalid prop-type.";
					}
				});
				Object.keys(compRecord.component.propTypes).forEach((propName) => {
					if (compRecord.component.propTypes[propName].required && typeof compRecord.component.props[propName] === "undefined") {
						Logger.error(`The prop ${propName} is required but hasn't been defined! Consider adding a default value.`);
						throw "Required prop not defined.";
					}
				});
			});
		}
	};
	// src/helpers/get-bind-strategies-from-parsed-attribute.ts
	var getBindStrategiesFromParsedAttribute = (parsedAttribute) => {
		if (!Array.isArray(parsedAttribute)) {
			Logger.error("Invalid data when trying to parse data-bind attribute", parsedAttribute);
			throw "Syntax error data-bind.";
		}
		const dataBindStrategy = [];
		parsedAttribute.forEach((word) => {
			if (typeof word !== "string") {
				Logger.error("Invalid data when trying to parse data-bind attribute", parsedAttribute);
				throw "Syntax error data-bind.";
			}
			const matches = word.match(/^(.+):(.+)\.(.+)$/);
			if (matches === null) {
				Logger.error("Invalid syntax when trying to parse a data-bind strategy", word);
				throw "Syntax error data-bind.";
			}
			dataBindStrategy.push({
				strategyName: matches[1],
				componentName: matches[2],
				propName: matches[3]
			});
		});
		return dataBindStrategy;
	};
	// src/helpers/get-nearest-component.ts
	var getNearestComponent = (element, componentName, JsFusion) => {
		let currentParent = element;
		let localRegistry;
		while (currentParent && currentParent.nodeName.toLowerCase() !== "html") {
			localRegistry = getComponentsFromElement(currentParent, JsFusion.componentRegistry);
			for (let i = 0; i < localRegistry.length; i++) if (localRegistry[i].name === componentName) return localRegistry[i].component;
			currentParent = currentParent.parentElement;
		}
		return null;
	};
	// src/handlers/bind-handler.ts
	var BindHandler = class extends AbstractHandler {
		handleAttribute(attribute, element) {
			getBindStrategiesFromParsedAttribute(parseAttribute(element, attribute)).forEach((bindStrategy) => {
				Logger.log(`Attempting to bind for ${bindStrategy.strategyName} on "${bindStrategy.componentName}.${bindStrategy.propName}".`);
				if (typeof this.runtime.dataBindHandlers.handlers[bindStrategy.strategyName] === "undefined") {
					Logger.log(`Error trying to bind for strategy "${bindStrategy.strategyName}". No such strategy exists!`);
					throw "Invalid data-bind strategy.";
				}
				const strategyHandler = this.runtime.dataBindHandlers.handlers[bindStrategy.strategyName];
				const component = getNearestComponent(element, bindStrategy.componentName, this.runtime);
				if (component === null) {
					Logger.log(`Error trying to find component "${bindStrategy.componentName}" for data binding. Have you misspelled the component name?`);
					throw "Invalid component in data-bind. Component not found.";
				}
				const initialPropValue = component.props[bindStrategy.propName];
				if (typeof initialPropValue === "undefined") {
					Logger.log(`Error trying to bind "${bindStrategy.strategyName}" to "${bindStrategy.componentName}.${bindStrategy.propName}". The prop doesn't exist.`);
					throw "Invalid prop name in data-bind. Found component but no prop found.";
				}
				component.addPropSideEffect(bindStrategy.propName, (propValue) => {
					strategyHandler.updateBinding(element, propValue);
				});
				strategyHandler.updateBinding(element, initialPropValue);
			});
		}
	};
	// src/helpers/get-event-handler-strategies-from-parsed-attribute.ts
	var getEventHandlerStrategiesFromParsedAttribute = (parsedAttribute) => {
		if (!Array.isArray(parsedAttribute)) {
			Logger.error("Invalid data when trying to parse data-on attribute", parsedAttribute);
			throw "Syntax error data-on.";
		}
		const eventHandlerStrategy = [];
		parsedAttribute.forEach((word) => {
			if (typeof word !== "string") {
				Logger.error("Invalid data when trying to parse data-on attribute", parsedAttribute);
				throw "Syntax error data-on.";
			}
			const matches = word.match(/^(.+):(.+)\.(.+)$/);
			if (matches === null) {
				Logger.error("Invalid syntax when trying to parse a data-on strategy", word);
				throw "Syntax error data-on.";
			}
			eventHandlerStrategy.push({
				eventName: matches[1],
				componentName: matches[2],
				callbackName: matches[3]
			});
		});
		return eventHandlerStrategy;
	};
	// src/handlers/event-handler.ts
	var EventHandler = class extends AbstractHandler {
		handleAttribute(attribute, element) {
			getEventHandlerStrategiesFromParsedAttribute(parseAttribute(element, attribute)).forEach((eventHandlerStrategy) => {
				Logger.log(`Attempting to bind event ${eventHandlerStrategy.eventName} on "${eventHandlerStrategy.componentName}.${eventHandlerStrategy.callbackName}".`);
				const component = getNearestComponent(element, eventHandlerStrategy.componentName, this.runtime);
				if (component === null) {
					Logger.log(`Error trying to find component "${eventHandlerStrategy.componentName}" for event handler binding. Have you misspelled the component name?`);
					throw "Invalid component in data-on. Component not found.";
				}
				if (typeof component[eventHandlerStrategy.callbackName] !== "function") {
					Logger.log(`Error trying to bind "${eventHandlerStrategy.eventName}" to "${eventHandlerStrategy.componentName}.${eventHandlerStrategy.callbackName}". The callback function doesn't exist or it's not a function.`);
					throw "Invalid callback in data-on. Found component but no proper callback found.";
				}
				component.addEventHandler(eventHandlerStrategy.eventName, component[eventHandlerStrategy.callbackName], element);
			});
		}
	};
	// src/helpers/get-ref-strategies-from-parsed-attribute.ts
	var getRefStrategiesFromParsedAttribute = (parsedAttribute) => {
		if (!Array.isArray(parsedAttribute)) {
			Logger.error("Invalid data when trying to parse data-ref attribute", parsedAttribute);
			throw "Syntax error data-ref.";
		}
		const dataRefStrategy = [];
		parsedAttribute.forEach((word) => {
			if (typeof word !== "string") {
				Logger.error("Invalid data when trying to parse data-ref attribute", parsedAttribute);
				throw "Syntax error data-ref.";
			}
			const matches = word.match(/^(.+)\.(.+)$/);
			if (matches === null) {
				Logger.error("Invalid syntax when trying to parse a data-ref strategy", word);
				throw "Syntax error data-ref.";
			}
			dataRefStrategy.push({
				componentName: matches[1],
				refName: matches[2]
			});
		});
		return dataRefStrategy;
	};
	// src/handlers/ref-handler.ts
	var RefHandler = class extends AbstractHandler {
		handleAttribute(attribute, element) {
			getRefStrategiesFromParsedAttribute(parseAttribute(element, attribute)).forEach((refStrategy) => {
				Logger.log(`Attempting to bind a ref on "${refStrategy.componentName}.${refStrategy.refName}".`);
				const component = getNearestComponent(element, refStrategy.componentName, this.runtime);
				if (component === null) {
					Logger.log(`Error trying to find component "${refStrategy.componentName}" for data ref. Have you misspelled the component name?`);
					throw "Invalid component in data-ref. Component not found.";
				}
				component.addRef(refStrategy.refName, element);
			});
		}
	};
	// src/data-bind-strategies.ts
	var DataBindStrategies = class {
		constructor() {
			this.handlers = {};
		}
		registerDataBindStrategy(strategyName, handler) {
			if (this.handlers[strategyName]) {
				Logger.error(`Initialization Error: Handler for data bind strategy ${strategyName} already registered. You can only register one callback per bind strategy.`);
				throw "Data bind strategy initialization error.";
			}
			this.handlers[strategyName] = handler;
		}
	};
	// src/bind-strategies/abstract-data-binder.ts
	var AbstractDataBinder = class {
		updateBinding(element, value) {}
	};
	// src/bind-strategies/text-data-binder.ts
	var TextDataBinder = class extends AbstractDataBinder {
		updateBinding(element, value) {
			element.innerText = value === null ? "" : value;
		}
	};
	// src/helpers/get-children-components-from-tree.ts
	var getChildrenComponentsFromTree = (nodes, componentRegistry) => {
		const components = [];
		nodes.forEach((node) => {
			if (node instanceof Element) {
				const localRegistry = getComponentsFromElement(node, componentRegistry);
				if (localRegistry.length > 0) localRegistry.forEach((compRecord) => {
					components.push(compRecord.component);
				});
				else if (node.childNodes.length) getChildrenComponentsFromTree(node.childNodes, componentRegistry).forEach((subComponent) => {
					components.push(subComponent);
				});
			}
		});
		return components;
	};
	// src/helpers/get-parent-for-deferred-prop.ts
	var getParentForDeferredProp = (component, propValue) => {
		if (!isDeferredPropType(propValue)) return null;
		const parts = propValue["#parentProp"].split(".");
		if (parts.length > 2) return null;
		if (component.parent === null) return null;
		if (parts.length === 2) {
			if (component.parents === null) return null;
			if (typeof component.parents[parts[0]] === "undefined") return null;
			return component.parents[parts[0]];
		}
		if (component.parents !== null && Object.keys(component.parents).length > 1) return null;
		return component.parent;
	};
	// src/helpers/get-prop-name-for-deferred-prop.ts
	var getPropNameForDeferredProp = (propValue) => {
		if (!isDeferredPropType(propValue)) return null;
		const parts = propValue["#parentProp"].split(".");
		if (parts.length > 2) return null;
		return parts[parts.length - 1];
	};
	// src/props.ts
	var ComponentProps = class {
		constructor(component) {
			this._valueMap = {};
			this._component = component;
		}
		addProp(propName, value) {
			if (isDeferredPropType(value) && getParentForDeferredProp(this._component, value) === null) {
				Logger.error(`Invalid prop definition: Cannot find the right component to get value from (${value["#parentProp"]}).`);
				throw "Invalid prop value for deferred prop.";
			}
			Object.defineProperty(this, propName, {
				get: () => {
					const rawValue = this._valueMap[propName];
					if (isDeferredPropType(rawValue)) {
						const parentCmp = getParentForDeferredProp(this._component, rawValue);
						if (parentCmp === null) {
							Logger.error(`Attempting to get value for deferred prop "${value["#parentProp"]}" but no such parent exists.`);
							throw "Invalid prop value for deferred prop.";
						}
						return parentCmp.props[getPropNameForDeferredProp(rawValue)];
					}
					return this._valueMap[propName];
				},
				set: (value) => {
					const oldProps = this.getPropValues();
					if (this._component.propTypes[propName] === null) {
						Logger.error(`Attempting to assign property ${propName} but it wasn't defined in propTypes. Did you forget to redefine setPropTypes() in your controller and make it return an object?`);
						throw "Attempting to set a non defined prop";
					}
					if (!isValidPropType(this._component.propTypes[propName], value)) {
						Logger.error(`Invalid prop type for ${propName}.`, this._component.propTypes[propName], value);
						throw "Invalid prop-type.";
					}
					if (isDeferredPropType(value)) {
						if (getParentForDeferredProp(this._component, value) === null) {
							Logger.error(`Attempting to set a prop to a deferred prop "${value["#parentProp"]}" but no such parent exists.`);
							throw "Invalid prop value for deferred prop.";
						}
						this._valueMap[propName] = value;
						this.handleSideEffects(propName, oldProps);
						this.updatePropsAttribute(propName);
					} else if (isDeferredPropType(this._valueMap[propName])) {
						const parentCmp = getParentForDeferredProp(this._component, this._valueMap[propName]);
						if (parentCmp === null) {
							Logger.error(`Attempting to assign a value for deferred prop "${this._valueMap[propName]["#parentProp"]}" but no such parent exists.`);
							throw "Invalid prop value for deferred prop.";
						}
						parentCmp.props[getPropNameForDeferredProp(this._valueMap[propName])] = value;
						this.handleSideEffects(propName, oldProps);
					} else {
						this._valueMap[propName] = value;
						this.handleSideEffects(propName, oldProps);
						this.updatePropsAttribute(propName);
					}
				}
			});
			this._valueMap[propName] = value;
			this.handleSideEffects(propName, null);
		}
		handleSideEffects(propName, oldProps) {
			const newProps = this.getPropValues();
			this._component.onPropChanged(oldProps, newProps, propName);
			if (typeof this._component.propSideEffects[propName] !== "undefined") this._component.propSideEffects[propName].forEach((callback) => {
				callback(this[propName]);
			});
			this._component.children.forEach((childComponent) => {
				if (typeof childComponent.props[propName] !== "undefined") childComponent.props.handleSideEffects(propName, oldProps);
			});
		}
		getPropValues() {
			const propObject = {};
			Object.keys(this._component.propTypes).forEach((propName) => {
				propObject[propName] = this[propName];
			});
			return propObject;
		}
		/**
		* Updates the props attribute in the DOM Element that hosts this component
		*/
		updatePropsAttribute(propName) {
			const attributeValue = this._component.element.getAttribute("data-props");
			if (!attributeValue) return;
			const componentName = this._component.componentName;
			try {
				const propObject = JSON.parse(attributeValue);
				if (typeof propObject[componentName] !== "undefined" && typeof propObject[componentName][propName] !== "undefined") {
					if (isDeferredPropType(propObject[componentName][propName])) return;
					propObject[componentName][propName] = this._valueMap[propName];
					this._component.element.setAttribute("data-props", JSON.stringify(propObject));
					return;
				}
				if (typeof propObject[propName] !== "undefined") {
					if (isDeferredPropType(propObject[propName])) return;
					propObject[propName] = this._valueMap[propName];
					this._component.element.setAttribute("data-props", JSON.stringify(propObject));
					return;
				}
			} catch (e) {
				const words = attributeValue.split(",");
				for (let i = 0; i < words.length; i++) {
					words[i] = words[i].trim();
					const matches = words[i].match(getPropParsingRegex());
					if (matches !== null) {
						if ((typeof matches[2] !== "undefined" && componentName === matches[2] || typeof matches[2] === "undefined") && matches[3] === propName && typeof matches[4] === "undefined") {
							words[i] = typeof matches[2] !== "undefined" ? `${matches[2]}.${matches[3]}: ${JSON.stringify(this._valueMap[propName]).trim()}` : `${matches[3]}: ${JSON.stringify(this._valueMap[propName]).trim()}`;
							break;
						}
					}
				}
				let output = words[0].trim();
				for (let i = 1; i < words.length; i++) output += ", " + words[i].trim();
				this._component.element.setAttribute("data-props", output);
				return;
			}
		}
	};
	// src/component.ts
	/**
	* This is the framework abstract component class.
	*
	* All components should derive from this class, and add proper functionality
	*/
	var Component = class {
		constructor(element, componentRegistry, name) {
			this.componentRegistry = componentRegistry;
			this._element = element;
			this.props = new ComponentProps(this);
			this.propSideEffects = {};
			this._refs = {};
			this._eventHandlers = [];
			this._propTypes = this.setPropTypes();
			this._componentName = name;
			this.initializePropTypes();
		}
		get element() {
			return this._element;
		}
		get propTypes() {
			return this._propTypes;
		}
		get refs() {
			return this._refs;
		}
		get eventHandlers() {
			return this._eventHandlers;
		}
		get componentName() {
			return this._componentName;
		}
		setPropTypes() {
			return {};
		}
		onCreated() {}
		onPropChanged(oldProps, newProps, propName) {}
		onDestroyed() {}
		/**
		* Initializes PropTypes for the Component when Props have
		* default values.
		*/
		initializePropTypes() {
			let hasRequiredProps = false;
			Object.keys(this.propTypes).forEach((propName) => {
				if (this.propTypes[propName].required && typeof this.propTypes[propName].defaultValue === "undefined") hasRequiredProps = true;
				if (typeof this.propTypes[propName].defaultValue !== "undefined") this.createProp(propName, this.propTypes[propName].defaultValue);
			});
			if (hasRequiredProps && !this.element.hasAttribute("data-props")) {
				Logger.error("Failed to initialize component. The component has required props but no data-props attribute found.");
				throw "Failed to initialize component. The component has required props but no data-props attribute found.";
			}
		}
		get children() {
			let currentChildren = this.element.childNodes;
			return getChildrenComponentsFromTree(currentChildren, this.componentRegistry);
		}
		get parents() {
			let currentParent = this.element.parentElement;
			let localRegistry;
			while (currentParent && currentParent.nodeName.toLowerCase() !== "html") {
				localRegistry = getComponentsFromElement(currentParent, this.componentRegistry);
				if (localRegistry.length > 0) {
					const components = {};
					localRegistry.forEach((compRecord) => {
						components[compRecord.name] = compRecord.component;
					});
					return components;
				}
				currentParent = currentParent.parentElement;
			}
			return null;
		}
		get parent() {
			let currentParent = this.element.parentElement;
			let localRegistry;
			while (currentParent && currentParent.nodeName.toLowerCase() !== "html") {
				localRegistry = getComponentsFromElement(currentParent, this.componentRegistry);
				if (localRegistry.length > 0) return localRegistry[0].component;
				currentParent = currentParent.parentElement;
			}
			return null;
		}
		createProp(propName, value) {
			if (typeof this.props[propName] !== "undefined") {
				this.props[propName] = value;
				return;
			}
			Logger.log(`Creating prop ${propName}`, value);
			this.props.addProp(propName, value);
		}
		addPropSideEffect(propName, handler) {
			if (typeof this.propSideEffects[propName] === "undefined") this.propSideEffects[propName] = [];
			this.propSideEffects[propName].push(handler);
		}
		addRef(refName, element) {
			if (typeof this._refs[refName] === "undefined") {
				this._refs[refName] = element;
				return;
			}
			if (!Array.isArray(this._refs[refName])) this._refs[refName] = [this._refs[refName]];
			this._refs[refName].push(element);
		}
		addEventHandler(eventName, callback, target) {
			const newEventHandler = {
				eventName,
				callback,
				boundCallback: callback.bind(this),
				target
			};
			this._eventHandlers.push(newEventHandler);
			target.addEventListener(eventName, newEventHandler.boundCallback);
		}
		emit(eventName, payload, element) {
			(typeof element !== "undefined" ? element : this.element).dispatchEvent(new CustomEvent(eventName, {
				bubbles: true,
				cancelable: true,
				detail: payload
			}));
		}
	};
	// src/runtime.ts
	/**
	* Main JsFusion framework runtime file. This is to be executed in every page load
	* and will start observing changes to the DOM in order to instantiate components.
	*/
	var Runtime = class {
		constructor() {
			this.version = "1.0.0-alpha.5";
			this.componentRegistry = [];
			this.components = {};
			this.mutationObserver = new MutationObserver(this.mutationObserverHandler.bind(this));
			this.observableAttributes = new ObservableAttributes();
			this.dataBindHandlers = new DataBindStrategies();
			this.createdComponentsQueue = [];
			this.registerAttributeHandler("data-component", new ComponentHandler(this));
			this.registerAttributeHandler("data-props", new PropsHandler(this));
			this.registerAttributeHandler("data-bind", new BindHandler(this));
			this.registerAttributeHandler("data-on", new EventHandler(this));
			this.registerAttributeHandler("data-ref", new RefHandler(this));
			this.registerDataBindStrategy("text", new TextDataBinder());
		}
		mutationObserverHandler(mutationList) {
			mutationList.forEach((mutation) => {
				Logger.log(mutation);
			});
		}
		start() {
			const attributeList = Object.keys(this.observableAttributes.attributes);
			attributeList.forEach((attributeName) => {
				document.body.querySelectorAll("*[" + attributeName + "]").forEach((componentElement) => {
					try {
						this.observableAttributes.attributes[attributeName].handleAttribute(attributeName, componentElement);
					} catch (e) {
						console.error(`Error processing ${attributeName} on`, componentElement, e);
					}
				});
			});
			this.mutationObserver.observe(document.body, {
				attributes: true,
				attributeFilter: attributeList,
				attributeOldValue: true,
				childList: true,
				subtree: true
			});
			this.flushCreatedComponentQueue();
		}
		registerComponent(componentName, component) {
			Logger.log(`Registering component "${componentName}" for general use.`);
			if (typeof this.components[componentName] === "undefined") this.components[componentName] = component;
		}
		registerComponentElement(componentName, element) {
			Logger.log(`Registering component "${componentName}" on`, element);
			if (typeof this.components[componentName] === "undefined") {
				Logger.error(`The component "${componentName}" is not registered in JsFusion. Did you forget to run Runtime.registerComponent('${componentName}', MyComponentClass)?`);
				throw "Error while instantiating component";
			}
			const componentClass = this.components[componentName];
			this.componentRegistry.forEach((register) => {
				if (register.node === element && register.name === componentName) {
					Logger.error(`The component "${componentName}" has been already instantiated for ${element}!`);
					throw "Error while instantiating component";
				}
			});
			this.componentRegistry.push({
				name: componentName,
				component: new componentClass(element, this.componentRegistry, componentName),
				node: element
			});
			this.createdComponentsQueue.push(this.componentRegistry[this.componentRegistry.length - 1].component);
		}
		flushCreatedComponentQueue() {
			while (this.createdComponentsQueue.length) {
				const component = this.createdComponentsQueue.pop();
				try {
					component.onCreated();
				} catch (e) {
					console.error(`Error in onCreated of "${component.componentName}" on`, component.element, e);
				}
			}
		}
		destroyComponentRegistry(index) {
			if (index >= 0 && index < this.componentRegistry.length) {
				this.componentRegistry[index].component.onDestroyed();
				this.componentRegistry[index].component.eventHandlers.forEach((handler) => {
					handler.target.removeEventListener(handler.eventName, handler.boundCallback);
				});
				this.componentRegistry.splice(index, 1);
			}
		}
		registerAttributeHandler(attributeName, handler) {
			this.observableAttributes.registerAttributeHandler(attributeName, handler);
		}
		registerDataBindStrategy(strategyName, handler) {
			this.dataBindHandlers.registerDataBindStrategy(strategyName, handler);
		}
	};
	exports.AbstractHandler = AbstractHandler;
	exports.Component = Component;
	exports.Runtime = Runtime;
	exports.getNearestComponent = getNearestComponent;
	exports.parseAttribute = parseAttribute;
});
